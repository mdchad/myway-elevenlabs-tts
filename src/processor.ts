import type { Collection } from "mongodb";
import type { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { access } from "fs/promises";
import { createWriteStream } from "fs";
import { join } from "path";
import type { Document, Stats } from "./types";
import { CONFIG } from "./config";

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function convertToAudio(
  doc: Document,
  eleven: ElevenLabsClient,
  language: "ms" | "ar" | "en",
  outputPath: string
): Promise<void> {
  // Extract text from content array based on language
  const text = doc.content[0]?.[language] || "";

  if (!text) {
    throw new Error(`No ${language} content found for hadith #${doc.number}`);
  }

  const audio = await eleven.textToSpeech.convert(CONFIG.VOICE_ID, {
    text: text,
    modelId: CONFIG.MODEL_ID,
  });

  // Stream directly to file
  const fileStream = createWriteStream(outputPath);
  audio.pipe(fileStream);

  // Wait for the stream to finish
  return new Promise((resolve, reject) => {
    fileStream.on("finish", resolve);
    fileStream.on("error", reject);
  });
}

export async function processDocument(
  doc: Document,
  eleven: ElevenLabsClient,
  collection: Collection<Document>,
  stats: Stats,
  language: "ms" | "ar" | "en"
): Promise<void> {
  const outputPath = join(CONFIG.OUTPUT_DIR, `${doc._id}_${language}.mp3`);

  // Skip if file already exists (resume capability)
  if (await fileExists(outputPath)) {
    stats.skipped++;
    await collection.updateOne(
      { _id: doc._id },
      { $set: { audioGenerated: true, audioPath: `${doc._id}_${language}.mp3` } }
    );
    return;
  }

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= CONFIG.MAX_RETRIES; attempt++) {
    try {
      await convertToAudio(doc, eleven, language, outputPath);

      // Success - update MongoDB
      await collection.updateOne(
        { _id: doc._id },
        {
          $set: {
            audioGenerated: true,
            audioPath: `${doc._id}_${language}.mp3`,
          },
          $unset: { error: "", retryCount: "" },
        }
      );

      stats.processed++;
      return;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      const isRateLimit =
        lastError.message.includes("rate") ||
        lastError.message.includes("429");

      console.error(
        `[Attempt ${attempt}/${CONFIG.MAX_RETRIES}] Failed ${doc._id}: ${lastError.message}`
      );

      if (isRateLimit) {
        console.log(
          `Rate limited. Pausing for ${CONFIG.RATE_LIMIT_PAUSE_MS / 1000}s...`
        );
        await sleep(CONFIG.RATE_LIMIT_PAUSE_MS);
      } else if (attempt < CONFIG.MAX_RETRIES) {
        // Exponential backoff for other errors
        const delay = CONFIG.RETRY_DELAY_MS * Math.pow(2, attempt - 1);
        console.log(`Retrying in ${delay / 1000}s...`);
        await sleep(delay);
      }
    }
  }

  // All retries exhausted - mark as failed
  stats.failed++;
  await collection.updateOne(
    { _id: doc._id },
    {
      $set: {
        audioGenerated: false,
        error: lastError?.message || "Unknown error",
        retryCount: CONFIG.MAX_RETRIES,
        lastAttempt: new Date(),
      },
    }
  );
}

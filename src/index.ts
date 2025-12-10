import { MongoClient } from "mongodb";
import pLimit from "p-limit";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { mkdir } from "fs/promises";

import type { Document, Stats } from "./types";
import { CONFIG } from "./config";
import { parseArgs } from "./cli";
import { buildQuery } from "./query";
import { processDocument } from "./processor";

function printProgress(stats: Stats) {
  const percent = (((stats.processed + stats.failed) / stats.total) * 100).toFixed(1);
  console.log(
    `[${percent}%] Processed: ${stats.processed} | Failed: ${stats.failed} | Skipped: ${stats.skipped} | Remaining: ${stats.total - stats.processed - stats.failed - stats.skipped}`
  );
}

async function main() {
  const options = parseArgs();
  const { mode, concurrency, books, chapters, language, limit } = options;

  // Print header
  console.log("=".repeat(60));
  console.log("Hadith TTS Batch Processor");
  console.log("=".repeat(60));
  console.log(`Mode: ${mode}`);
  console.log(`Language: ${language}`);
  console.log(`Concurrency: ${concurrency}`);
  if (books.length > 0) {
    console.log(`Books: ${books.join(", ")}`);
  }
  if (chapters.length > 0) {
    console.log(`Chapters: ${chapters.length} chapter(s) selected`);
  }
  if (limit !== undefined) {
    console.log(`Limit: ${limit} document(s)`);
  }
  console.log(`Output directory: ${CONFIG.OUTPUT_DIR}`);
  console.log("=".repeat(60));

  // Validate environment
  if (!process.env.ELEVEN_API_KEY) {
    console.error("Error: ELEVEN_API_KEY environment variable is required");
    process.exit(1);
  }

  // Setup
  await mkdir(CONFIG.OUTPUT_DIR, { recursive: true });

  const eleven = new ElevenLabsClient({ apiKey: process.env.ELEVEN_API_KEY });
  const limit = pLimit(concurrency);

  const client = new MongoClient(CONFIG.MONGO_URI);
  await client.connect();
  console.log("Connected to MongoDB");

  const db = client.db(CONFIG.DB_NAME);
  const collection = db.collection<Document>(CONFIG.COLLECTION_NAME);

  const query = buildQuery(options);
  const total = await collection.countDocuments(query);

  if (total === 0) {
    console.log("No documents to process!");
    await client.close();
    return;
  }

  console.log(`Documents to process: ${total}`);
  console.log("-".repeat(60));

  const stats: Stats = { processed: 0, failed: 0, skipped: 0, total };

  // Process in batches
  let cursor = collection.find(query).batchSize(CONFIG.BATCH_SIZE);

  // Apply limit if specified
  if (limit !== undefined) {
    cursor = cursor.limit(limit);
  }

  let batch: Document[] = [];

  for await (const doc of cursor) {
    batch.push(doc);

    if (batch.length >= CONFIG.BATCH_SIZE) {
      await Promise.all(
        batch.map((d) =>
          limit(async () => {
            await processDocument(d, eleven, collection, stats, language);
            if ((stats.processed + stats.failed) % 50 === 0) {
              printProgress(stats);
            }
          })
        )
      );
      batch = [];
    }
  }

  // Process remaining documents
  if (batch.length > 0) {
    await Promise.all(
      batch.map((d) =>
        limit(async () => {
          await processDocument(d, eleven, collection, stats, language);
          if ((stats.processed + stats.failed) % 50 === 0) {
            printProgress(stats);
          }
        })
      )
    );
  }

  // Final report
  console.log("=".repeat(60));
  console.log("COMPLETE");
  console.log("=".repeat(60));
  console.log(`Total processed: ${stats.processed}`);
  console.log(`Total failed: ${stats.failed}`);
  console.log(`Total skipped: ${stats.skipped}`);
  console.log("=".repeat(60));

  await client.close();
}

// Graceful shutdown
let isShuttingDown = false;
process.on("SIGINT", async () => {
  if (isShuttingDown) {
    console.log("\nForce quitting...");
    process.exit(1);
  }
  isShuttingDown = true;
  console.log("\nGracefully shutting down... (press Ctrl+C again to force)");
  console.log("Progress has been saved. Run again to resume.");
  process.exit(0);
});

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

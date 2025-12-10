import type { CliOptions, RunMode } from "./types";
import { CONFIG } from "./config";

export function parseArgs(): CliOptions {
  const args = process.argv.slice(2);

  // Mode
  let mode: RunMode = "normal";
  if (args.includes("--retry")) mode = "retry";
  if (args.includes("--all")) mode = "all";

  // Concurrency
  const concurrencyIndex = args.indexOf("--concurrency");
  const concurrency =
    concurrencyIndex !== -1 && args[concurrencyIndex + 1]
      ? parseInt(args[concurrencyIndex + 1], 10)
      : CONFIG.CONCURRENCY;

  // Language (--lang ms, --lang ar, or --lang en)
  const langIndex = args.indexOf("--lang");
  const language: "ms" | "ar" | "en" =
    langIndex !== -1 && args[langIndex + 1] && ["ms", "ar", "en"].includes(args[langIndex + 1])
      ? (args[langIndex + 1] as "ms" | "ar" | "en")
      : "ms"; // Default to Malay

  // Books (can be multiple: --book sahih_bukhari --book sahih_muslim)
  const books: string[] = [];
  args.forEach((arg, i) => {
    if (arg === "--book" && args[i + 1]) {
      books.push(args[i + 1]);
    }
  });

  // Chapters (can be multiple: --chapter chapter-id-1 --chapter chapter-id-2)
  const chapters: string[] = [];
  args.forEach((arg, i) => {
    if (arg === "--chapter" && args[i + 1]) {
      chapters.push(args[i + 1]);
    }
  });

  // Limit (--limit N to process only N documents)
  const limitIndex = args.indexOf("--limit");
  const limit =
    limitIndex !== -1 && args[limitIndex + 1]
      ? parseInt(args[limitIndex + 1], 10)
      : undefined;

  return { mode, concurrency, books, chapters, language, limit };
}

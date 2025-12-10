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

  // Books (can be multiple: --book Genesis --book Exodus)
  const books: string[] = [];
  args.forEach((arg, i) => {
    if (arg === "--book" && args[i + 1]) {
      books.push(args[i + 1]);
    }
  });

  // Chapter range
  const chapterFromIndex = args.indexOf("--chapter-from");
  const chapterFrom =
    chapterFromIndex !== -1 && args[chapterFromIndex + 1]
      ? parseInt(args[chapterFromIndex + 1], 10)
      : undefined;

  const chapterToIndex = args.indexOf("--chapter-to");
  const chapterTo =
    chapterToIndex !== -1 && args[chapterToIndex + 1]
      ? parseInt(args[chapterToIndex + 1], 10)
      : undefined;

  // Single chapter shorthand (--chapter 5 is same as --chapter-from 5 --chapter-to 5)
  const chapterIndex = args.indexOf("--chapter");
  if (chapterIndex !== -1 && args[chapterIndex + 1]) {
    const chapter = parseInt(args[chapterIndex + 1], 10);
    return { mode, concurrency, books, chapterFrom: chapter, chapterTo: chapter };
  }

  return { mode, concurrency, books, chapterFrom, chapterTo };
}

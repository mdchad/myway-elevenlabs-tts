import type { CliOptions } from "./types";

export function buildQuery(options: CliOptions): object {
  const { mode, books, chapterFrom, chapterTo } = options;

  // Base query based on mode
  let baseQuery: object;
  switch (mode) {
    case "retry":
      baseQuery = { audioGenerated: false, error: { $exists: true } };
      break;
    case "all":
      baseQuery = {};
      break;
    case "normal":
    default:
      baseQuery = { audioGenerated: { $ne: true } };
  }

  // Build filter conditions
  const conditions: object[] = [baseQuery];

  // Book filter
  if (books.length === 1) {
    conditions.push({ book: books[0] });
  } else if (books.length > 1) {
    conditions.push({ book: { $in: books } });
  }

  // Chapter filter
  if (chapterFrom !== undefined && chapterTo !== undefined) {
    conditions.push({ chapter: { $gte: chapterFrom, $lte: chapterTo } });
  } else if (chapterFrom !== undefined) {
    conditions.push({ chapter: { $gte: chapterFrom } });
  } else if (chapterTo !== undefined) {
    conditions.push({ chapter: { $lte: chapterTo } });
  }

  // Combine with $and if multiple conditions
  return conditions.length > 1 ? { $and: conditions } : baseQuery;
}

import type { CliOptions } from "./types";

export function buildQuery(options: CliOptions): object {
  const { mode, books, chapters } = options;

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

  // Book filter (using book_name field)
  if (books.length === 1) {
    conditions.push({ book_name: books[0] });
  } else if (books.length > 1) {
    conditions.push({ book_name: { $in: books } });
  }

  // Chapter filter (using chapter_id field)
  if (chapters.length === 1) {
    conditions.push({ chapter_id: chapters[0] });
  } else if (chapters.length > 1) {
    conditions.push({ chapter_id: { $in: chapters } });
  }

  // Combine with $and if multiple conditions
  return conditions.length > 1 ? { $and: conditions } : baseQuery;
}

import { ObjectId } from "mongodb";

export interface HadithContent {
  en?: string;
  ms?: string;
  ar?: string;
}

export interface Document {
  _id: ObjectId;
  content: HadithContent[];
  number: number;
  book_name: string;
  chapter_id?: string;
  book_title?: {
    en?: string;
    ms?: string;
    ar?: string;
  };
  chapter_title?: {
    en?: string;
    ms?: string;
    ar?: string;
  };
  audioGenerated?: boolean;
  audioPath?: string;
  error?: string;
  retryCount?: number;
  lastAttempt?: Date;
}

export interface Stats {
  processed: number;
  failed: number;
  skipped: number;
  total: number;
}

export type RunMode = "normal" | "retry" | "all";

export interface CliOptions {
  mode: RunMode;
  concurrency: number;
  books: string[];
  chapters: string[];
  language: "ms" | "ar" | "en";
  limit?: number;
}

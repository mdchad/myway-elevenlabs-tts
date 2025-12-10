import { ObjectId } from "mongodb";

export interface Document {
  _id: ObjectId;
  text: string;
  book?: string;
  chapter?: number;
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
  chapterFrom?: number;
  chapterTo?: number;
}

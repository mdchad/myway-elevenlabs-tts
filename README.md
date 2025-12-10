# TTS Batch Processor

Batch convert MongoDB documents to audio using ElevenLabs TTS.

## Setup

```bash
# Install dependencies
bun install

# Copy and configure environment variables
cp .env.example .env
```

## Usage

```bash
# Process all unprocessed documents
bun run start

# Retry only failed documents
bun run retry

# Or with flags directly
bun run tts-processor.ts --retry

# Process ALL documents (including already processed - for regeneration)
bun run tts-processor.ts --all

# Adjust concurrency (default: 28)
bun run tts-processor.ts --concurrency 15
```

## Filtering by Book and Chapter

```bash
# Process a specific book
bun run tts-processor.ts --book Genesis

# Process multiple books
bun run tts-processor.ts --book Genesis --book Exodus

# Process a specific chapter across all books
bun run tts-processor.ts --chapter 5

# Process chapter range
bun run tts-processor.ts --chapter-from 1 --chapter-to 10

# Process chapters from a starting point
bun run tts-processor.ts --chapter-from 5

# Process chapters up to a point
bun run tts-processor.ts --chapter-to 20

# Combine book and chapter filters
bun run tts-processor.ts --book Genesis --chapter-from 1 --chapter-to 3

# Retry failed documents for a specific book
bun run tts-processor.ts --retry --book Exodus
```

## How It Works

1. Fetches documents from MongoDB in batches of 100
2. Processes up to 28 documents concurrently (configurable)
3. Each document retries up to 3 times on failure
4. Progress is saved to MongoDB - stop anytime and resume later
5. Failed documents are marked with error details for later retry

## MongoDB Document Schema

The script expects documents with these fields:

```typescript
{
  _id: ObjectId,
  text: string,            // Your text content (required)
  book: string,            // Book name (for filtering)
  chapter: number,         // Chapter number (for filtering)
  audioGenerated?: boolean, // Added by script
  audioPath?: string,       // Added by script
  error?: string,           // Added on failure
  retryCount?: number,      // Added on failure
  lastAttempt?: Date        // Added on failure
}
```

## Flags

| Flag | Description |
|------|-------------|
| `--retry` | Only process documents that previously failed |
| `--all` | Process all documents, even already completed ones |
| `--concurrency N` | Set max concurrent API requests (default: 28) |
| `--book NAME` | Filter by book name (can be used multiple times) |
| `--chapter N` | Filter by specific chapter |
| `--chapter-from N` | Filter chapters >= N |
| `--chapter-to N` | Filter chapters <= N |

## Rate Limits

Based on your ElevenLabs plan:

| Plan | Flash/Turbo | Other Models |
|------|-------------|--------------|
| Scale | 30 | 15 |
| Pro | 20 | 10 |
| Creator | 10 | 5 |

Adjust `--concurrency` accordingly. The script automatically pauses on rate limit errors.

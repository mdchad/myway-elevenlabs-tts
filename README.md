# Hadith TTS Batch Processor

Batch convert hadith documents from MongoDB to audio using ElevenLabs TTS. Supports Arabic, Malay, and English content.

## Setup

```bash
# Install dependencies
bun install

# Copy and configure environment variables
cp .env.example .env
```

## Usage

```bash
# Process all unprocessed hadiths (default: Malay language)
bun run start

# Process with specific language
bun run src/index.ts --lang ar  # Arabic
bun run src/index.ts --lang ms  # Malay
bun run src/index.ts --lang en  # English

# Retry only failed documents
bun run retry

# Process ALL documents (including already processed - for regeneration)
bun run src/index.ts --all

# Adjust concurrency (default: 28)
bun run src/index.ts --concurrency 15
```

## Filtering by Book and Chapter

```bash
# Process a specific hadith book
bun run src/index.ts --book sahih_bukhari

# Process multiple books
bun run src/index.ts --book sahih_bukhari --book sahih_muslim

# Process specific chapter(s) by chapter_id
bun run src/index.ts --chapter b41e181d-167e-4ed4-bba2-a81f0af12077
bun run src/index.ts --chapter chapter-id-1 --chapter chapter-id-2

# Combine filters
bun run src/index.ts --book sahih_bukhari --chapter chapter-id --lang ar

# Retry failed documents for a specific book in Arabic
bun run src/index.ts --retry --book sahih_bukhari --lang ar
```

## How It Works

1. Fetches documents from MongoDB in batches of 100
2. Processes up to 28 documents concurrently (configurable)
3. Each document retries up to 3 times on failure
4. Progress is saved to MongoDB - stop anytime and resume later
5. Failed documents are marked with error details for later retry

## MongoDB Hadith Document Schema

The script expects hadith documents with these fields:

```typescript
{
  _id: ObjectId,
  content: [                // Multilingual content (required)
    {
      ms: string,           // Malay text
      ar: string,           // Arabic text
      en: string            // English text
    }
  ],
  number: number,           // Hadith number (required)
  book_name: string,        // Book identifier like "sahih_bukhari" (required)
  chapter_id: string,       // Chapter UUID (for filtering)
  book_title: {             // Optional
    ms: string,
    ar: string,
    en: string
  },
  chapter_title: {          // Optional
    ms: string,
    ar: string,
    en: string
  },
  audioGenerated?: boolean, // Added by script
  audioPath?: string,       // Added by script (format: {_id}_{lang}.mp3)
  error?: string,           // Added on failure
  retryCount?: number,      // Added on failure
  lastAttempt?: Date        // Added on failure
}
```

## Flags

| Flag | Description |
|------|-------------|
| `--lang LANG` | Language to process: `ms` (Malay), `ar` (Arabic), `en` (English). Default: `ms` |
| `--retry` | Only process documents that previously failed |
| `--all` | Process all documents, even already completed ones |
| `--concurrency N` | Set max concurrent API requests (default: 28) |
| `--book NAME` | Filter by book_name (can be used multiple times) |
| `--chapter ID` | Filter by chapter_id (can be used multiple times) |

## Rate Limits

Based on your ElevenLabs plan:

| Plan | Flash/Turbo | Other Models |
|------|-------------|--------------|
| Scale | 30 | 15 |
| Pro | 20 | 10 |
| Creator | 10 | 5 |

Adjust `--concurrency` accordingly. The script automatically pauses on rate limit errors.

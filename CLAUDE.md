# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a batch TTS (Text-to-Speech) processor that converts MongoDB documents to audio files using the ElevenLabs API. The system processes documents concurrently with rate limiting, retry logic, and resume capability.

## Commands

### Run the processor
```bash
# Process all unprocessed documents
bun run start

# Retry only failed documents
bun run retry

# Process ALL documents (including already processed)
bun run src/index.ts --all

# Adjust concurrency (default: 28)
bun run src/index.ts --concurrency 15
```

### Filtering
```bash
# Process specific book(s)
bun run src/index.ts --book Genesis --book Exodus

# Process specific chapter or chapter range
bun run src/index.ts --chapter 5
bun run src/index.ts --chapter-from 1 --chapter-to 10

# Combine filters
bun run src/index.ts --book Genesis --chapter-from 1 --chapter-to 3 --retry
```

### Development
```bash
# Install dependencies
bun install

# Setup environment
cp .env.example .env
# Then edit .env with your actual credentials
```

## Architecture

### Entry Point Flow
`src/index.ts` orchestrates the entire processing pipeline:
1. Parses CLI arguments to determine run mode and filters
2. Connects to MongoDB and queries documents based on mode (normal/retry/all)
3. Processes documents in batches of 100
4. Uses p-limit for concurrency control (default 28 concurrent requests)
5. Updates MongoDB with progress after each document
6. Handles graceful shutdown (SIGINT) - progress is automatically saved to MongoDB

### Core Modules

**src/cli.ts**: Command-line argument parser
- Supports three modes: `normal` (default), `retry`, `all`
- Handles book and chapter filtering with multiple strategies
- Configurable concurrency limit

**src/query.ts**: MongoDB query builder
- Constructs appropriate query based on run mode and filters
- `normal`: `{ audioGenerated: { $ne: true } }` - unprocessed documents
- `retry`: `{ audioGenerated: false, error: { $exists: true } }` - failed documents
- `all`: `{}` - all documents (for regeneration)
- Combines mode query with book/chapter filters using `$and`

**src/processor.ts**: Document processing logic
- `processDocument()`: Main processing function with retry logic (3 attempts by default)
- `convertToAudio()`: Calls ElevenLabs TTS API and streams audio chunks
- File existence check enables resume capability - skips already generated files
- Implements exponential backoff for retries
- Rate limit detection: pauses for 60s when 429/rate limit errors occur
- Updates MongoDB document with success (`audioGenerated: true, audioPath`) or failure (`error, retryCount, lastAttempt`)

**src/config.ts**: Centralized configuration with environment variable fallbacks
- Concurrency, retry, and rate limit settings
- MongoDB connection parameters
- ElevenLabs voice ID and model ID
- Output directory path

**src/types.ts**: TypeScript type definitions
- `Document`: MongoDB document schema with audio processing fields
- `Stats`: Processing statistics (processed, failed, skipped, total)
- `RunMode`: Type-safe mode values
- `CliOptions`: Parsed CLI arguments structure

### Key Design Patterns

**Batch Processing**: Documents are fetched in batches of 100 from MongoDB cursor, then processed concurrently within each batch. This balances memory usage and throughput.

**Concurrency Control**: p-limit is used to cap concurrent API requests, preventing rate limits and overwhelming the API.

**Resume Capability**: Progress is saved to MongoDB after each document. The processor can be stopped (Ctrl+C) and restarted anytime - it will:
1. Skip files that already exist on disk (fast resume)
2. Query only unprocessed documents from MongoDB
3. Continue from where it left off

**Error Handling Strategy**:
- Transient errors: Retry up to 3 times with exponential backoff
- Rate limits: Pause entire batch for 60s, then retry
- Permanent failures: Mark document with error details in MongoDB for later review/retry

**State Management**: MongoDB serves as the source of truth for processing state:
- `audioGenerated: true` - successfully processed
- `audioGenerated: false` with `error` field - failed after retries
- Missing `audioGenerated` field - never attempted

## Environment Variables

Required:
- `ELEVEN_API_KEY` - ElevenLabs API key (no default, will error if missing)

Optional (with defaults in src/config.ts):
- `ELEVEN_VOICE_ID` - Voice to use for TTS
- `ELEVEN_MODEL_ID` - ElevenLabs model (default: eleven_multilingual_v2)
- `MONGO_URI` - MongoDB connection string
- `DB_NAME` - Database name
- `COLLECTION_NAME` - Collection name
- `OUTPUT_DIR` - Directory for audio output files

## MongoDB Document Schema

Input documents must have:
- `_id`: ObjectId (required)
- `text`: string (required) - content to convert to speech
- `book`: string (optional) - for filtering
- `chapter`: number (optional) - for filtering

The processor adds these fields:
- `audioGenerated`: boolean - processing status
- `audioPath`: string - filename (uses `${_id}.mp3`)
- `error`: string - error message if failed
- `retryCount`: number - number of retry attempts
- `lastAttempt`: Date - timestamp of last attempt

## Rate Limits

ElevenLabs API rate limits vary by plan. Adjust `--concurrency` accordingly:
- Scale: 30 req/s (Flash/Turbo), 15 req/s (other models)
- Pro: 20 req/s (Flash/Turbo), 10 req/s (other models)
- Creator: 10 req/s (Flash/Turbo), 5 req/s (other models)

The processor automatically detects rate limit errors and pauses for 60s.

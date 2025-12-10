export const CONFIG = {
  // Concurrency & Batching
  CONCURRENCY: 28,
  BATCH_SIZE: 100,
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 2000,
  RATE_LIMIT_PAUSE_MS: 60000,

  // ElevenLabs
  VOICE_ID: process.env.ELEVEN_VOICE_ID || "your-voice-id",
  MODEL_ID: process.env.ELEVEN_MODEL_ID || "eleven_multilingual_v2",

  // MongoDB
  MONGO_URI: process.env.MONGO_URI || "mongodb://localhost:27017",
  DB_NAME: process.env.DB_NAME || "your_db",
  COLLECTION_NAME: process.env.COLLECTION_NAME || "documents",

  // Output
  OUTPUT_DIR: process.env.OUTPUT_DIR || "./audio_output",
};

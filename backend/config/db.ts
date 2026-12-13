import mongoose from 'mongoose';

let mongoConnected = false;

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<{ mode: 'mongodb' | 'memory'; uri?: string }> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.log('[DB] MONGODB_URI not set. Using persistent in-memory store for preview.');
    mongoConnected = false;
    return { mode: 'memory' };
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3500,
    });
    mongoConnected = true;
    console.log('[DB] Connected to MongoDB successfully via Mongoose.');
    return { mode: 'mongodb', uri };
  } catch (err) {
    console.warn(
      '[DB] Could not reach MongoDB instance, falling back to persistent in-memory store:',
      err instanceof Error ? err.message : String(err)
    );
    mongoConnected = false;
    return { mode: 'memory' };
  }
}

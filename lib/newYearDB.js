import "server-only";

import mongoose from "mongoose";

const NEW_YEAR_MONGODB_URI =
  process.env.NEW_YEAR_MONGODB_URI;

// Same database used by the public website
const DATABASE_NAME = "test";

// ============================================
// GLOBAL CONNECTION CACHE
// ============================================

let cached = globalThis.newYearMongoConnection;

if (!cached) {
  cached = globalThis.newYearMongoConnection = {
    conn: null,
    promise: null,
  };
}

// ============================================
// CONNECT TO NEW YEAR DATABASE
// ============================================

export async function connectNewYearDB() {
  if (!NEW_YEAR_MONGODB_URI) {
    throw new Error(
      "NEW_YEAR_MONGODB_URI is missing in .env.local"
    );
  }

  if (
    cached.conn &&
    cached.conn.readyState === 1 &&
    cached.conn.name === DATABASE_NAME
  ) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .createConnection(NEW_YEAR_MONGODB_URI, {
        dbName: DATABASE_NAME,

        bufferCommands: false,

        maxPoolSize: 5,

        minPoolSize: 0,

        serverSelectionTimeoutMS: 10000,

        maxIdleTimeMS: 30000,
      })
      .asPromise();
  }

  try {
    cached.conn = await cached.promise;

    if (process.env.NODE_ENV === "development") {
      console.log(
        "🟢 New Year MongoDB Connected"
      );

      console.log(
        "New Year Database:",
        cached.conn.name
      );
    }

    return cached.conn;
  } catch (error) {
    cached.conn = null;

    console.error(
      "🔴 New Year MongoDB connection failed"
    );

    throw error;
  } finally {
    cached.promise = null;
  }
}
import mongoose from "mongoose";
import { config } from "./index.js";

let connecting: Promise<unknown> | null = null;

// Reuse one connection per warm serverless instance. Do not close it manually:
// closing the client while requests are running causes "Topology is closed" errors.
export const connectDB = async () => {
  const state = mongoose.connection.readyState;
  if (state === 1) return;

  if (state !== 2 || !connecting) {
    connecting = mongoose
      .connect(config.mongoUri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        connecting = null;
        throw error;
      });
  }
  await connecting;
};

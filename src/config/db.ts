import mongoose from "mongoose";
import { attachDatabasePool } from "@vercel/functions";
import { config } from "./index.js";

let attached = false;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 8000 });
  if (!attached) {
    attachDatabasePool(mongoose.connection.getClient());
    attached = true;
  }
};
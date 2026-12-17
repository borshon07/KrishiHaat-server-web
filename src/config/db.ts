import mongoose from "mongoose";
import { config } from "./index.js";

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(config.mongoUri);
};
import { model, Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: String, email: String, image: String, role: String, district: String,
    farmName: String, isVerified: Boolean, createdAt: Date,
  },
  { collection: "user", strict: false }
);

export const User = model("User", userSchema);
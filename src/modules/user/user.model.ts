import { model, Schema } from "mongoose";

const userSchema = new Schema(
  { name: String, email: String, role: String, isVerified: Boolean },
  { collection: "user", strict: false }
);

export const User = model("User", userSchema);
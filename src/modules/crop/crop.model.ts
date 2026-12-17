import { model, Schema } from "mongoose";

const cropSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ["Fruit", "Vegetable", "Rice & Grain", "Fish", "Honey & Dairy", "Spice"],
    },
    image: { type: String, required: true },
    season: { type: String, required: true },
    description: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Crop = model("Crop", cropSchema);
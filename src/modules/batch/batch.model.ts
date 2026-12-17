import { model, Schema } from "mongoose";

const text = { type: String, required: true };
const num = { type: Number, required: true };

const batchSchema = new Schema(
  {
    cropId: { type: Schema.Types.ObjectId, ref: "Crop", required: true },
    cropName: text, category: text, title: text, description: text,
    image: text, district: text,
    harvestDate: { type: Date, required: true },
    totalKg: num,
    availableKg: { ...num, min: 0 },
    pricePerKg: num, minOrderKg: num, deliveryCharge: num,
    status: {
      type: String,
      enum: ["open", "dispatched", "delivered", "cancelled"],
      default: "open",
    },
    operatorName: text, operatorEmail: text, farmName: text,
  },
  { timestamps: true }
);

export const Batch = model("Batch", batchSchema);
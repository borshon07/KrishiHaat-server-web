import { model, Schema } from "mongoose";

const orderSchema = new Schema(
  {
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", required: true },
    batchTitle: String,
    cropName: String,
    image: String,
    harvestDate: Date,
    operatorEmail: String,
    farmName: String,
    buyerName: String,
    buyerEmail: String,
    buyerPhone: String,
    deliveryAddress: String,
    deliveryDistrict: String,
    quantityKg: Number,
    pricePerKg: Number,
    deliveryCharge: Number,
    totalAmount: Number,
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "dispatched",
        "delivered",
        "failed",
        "cancelled",
      ],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refund_pending"],
      default: "unpaid",
    },
    tranId: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

orderSchema.index({ buyerEmail: 1, createdAt: -1 });
orderSchema.index({ batchId: 1, status: 1 });

export const Order = model("Order", orderSchema);

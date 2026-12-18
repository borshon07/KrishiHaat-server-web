import { model, Schema } from "mongoose";

const paymentSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    batchId: { type: Schema.Types.ObjectId, ref: "Batch" },
    tranId: String,
    valId: String,
    amount: Number,
    currency: { type: String, default: "BDT" },
    status: { type: String, enum: ["VALID", "FAILED", "CANCELLED"] },
    cardType: String,
    buyerEmail: String,
    operatorEmail: String,
    cropName: String,
  },
  { timestamps: true },
);

paymentSchema.index({ buyerEmail: 1, createdAt: -1 });
paymentSchema.index({ operatorEmail: 1, status: 1 });
paymentSchema.index({ batchId: 1, status: 1 });

export const Payment = model("Payment", paymentSchema);

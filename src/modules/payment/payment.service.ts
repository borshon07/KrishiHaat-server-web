import mongoose from "mongoose";
import Stripe from "stripe";
import { config } from "../../config/index.js";
import { AppError } from "../../utils/AppError.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "./payment.model.js";

type OrderDoc = InstanceType<typeof Order>;
type PaymentStatus = "VALID" | "FAILED" | "CANCELLED";

const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY as string);

export const initPayment = async (order: OrderDoc) => {
  const callback = `${config.serverUrl}/api/payment`;
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: String(order.buyerEmail),
    metadata: { tranId: order.tranId },
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "bdt",
        unit_amount: Math.round(Number(order.totalAmount) * 100),
        product_data: { name: `${order.batchTitle} (${order.quantityKg} kg)` },
      },
    }],
    success_url: `${callback}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${callback}/cancel?tran_id=${order.tranId}`,
  });
  if (!session.url) throw new AppError(502, "Payment could not be started");
  return session.url;
};

const record = (order: OrderDoc, status: PaymentStatus, valId = "", cardType = "") => ({
  orderId: order._id,
  batchId: order.batchId,
  tranId: order.tranId,
  amount: Number(order.totalAmount),
  status,
  valId,
  cardType,
  buyerEmail: String(order.buyerEmail),
  operatorEmail: String(order.operatorEmail),
  cropName: String(order.cropName),
});

export const confirmPayment = async (sessionId: string) => {
  const checkout = await stripe().checkout.sessions.retrieve(sessionId);
  const order = await Order.findOne({ tranId: checkout.metadata?.tranId ?? "" });
  if (
    !order ||
    checkout.payment_status !== "paid" ||
    checkout.amount_total !== Math.round(Number(order.totalAmount) * 100)
  ) {
    return null;
  }

  await mongoose.connection.transaction(async (session) => {
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "unpaid" },
      { status: "confirmed", paymentStatus: "paid" },
      { session, returnDocument: "after" }
    );
    if (!claimed) return;

    const batch = await Batch.findOneAndUpdate(
      { _id: order.batchId, status: "open", availableKg: { $gte: Number(order.quantityKg) } },
      { $inc: { availableKg: -Number(order.quantityKg) } },
      { session, returnDocument: "after" }
    );
    if (!batch) {
      await Order.updateOne(
        { _id: order._id },
        { status: "cancelled", paymentStatus: "refund_pending" },
        { session }
      );
    }
    await Payment.create(
      [record(order, "VALID", String(checkout.payment_intent), "card")],
      { session }
    );
  });
  return order.tranId;
};

export const cancelPayment = async (tranId: string) => {
  const order = await Order.findOneAndUpdate(
    { tranId, status: "pending" },
    { status: "failed" },
    { returnDocument: "after" }
  );
  if (order) await Payment.create(record(order, "CANCELLED"));
  return Order.findOne({ tranId });
};
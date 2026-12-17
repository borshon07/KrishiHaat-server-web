import mongoose from "mongoose";
import { config } from "../../config/index.js";
import { AppError } from "../../utils/AppError.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "./payment.model.js";

const gateway = "https://sandbox.sslcommerz.com";
type OrderDoc = InstanceType<typeof Order>;

export const initPayment = async (order: OrderDoc) => {
  const callback = `${config.serverUrl}/api/payment`;
  const res = await fetch(`${gateway}/gwprocess/v4/api.php`, {
    method: "POST",
    body: new URLSearchParams({
      store_id: config.sslStoreId,
      store_passwd: config.sslStorePassword,
      total_amount: String(order.totalAmount),
      currency: "BDT",
      tran_id: order.tranId,
      success_url: `${callback}/success`,
      fail_url: `${callback}/fail`,
      cancel_url: `${callback}/cancel`,
      cus_name: String(order.buyerName),
      cus_email: String(order.buyerEmail),
      cus_phone: String(order.buyerPhone),
      cus_add1: String(order.deliveryAddress),
      cus_city: String(order.deliveryDistrict),
      cus_postcode: "1000",
      cus_country: "Bangladesh",
      shipping_method: "NO",
      product_name: String(order.batchTitle),
      product_category: "Harvest",
      product_profile: "general",
    }),
  });
  const data = (await res.json()) as {
    status?: string;
    GatewayPageURL?: string;
    failedreason?: string;
  };
  if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
    console.error("SSLCommerz:", data.failedreason);
    throw new AppError(502, "Payment could not be started");
  }
  return data.GatewayPageURL;
};

type PaymentStatus = "VALID" | "FAILED" | "CANCELLED";

interface PaymentRecordInput {
  orderId: OrderDoc["_id"];
  batchId: OrderDoc["batchId"];
  tranId: string;
  valId?: string;
  amount: number;
  currency: "BDT";
  status: PaymentStatus;
  cardType?: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
}

const buildPaymentRecord = (
  order: OrderDoc,
  status: PaymentStatus,
  extra: Partial<Pick<PaymentRecordInput, "valId" | "cardType">> = {}
): PaymentRecordInput => ({
  orderId: order._id,
  batchId: order.batchId,
  tranId: order.tranId,
  amount: Number(order.totalAmount),
  currency: "BDT",
  status,
  buyerEmail: String(order.buyerEmail),
  operatorEmail: String(order.operatorEmail),
  cropName: String(order.cropName),
  ...extra,
});

export const confirmPayment = async (tranId: string, valId: string) => {
  const order = await Order.findOne({ tranId });
  if (!order) return false;
  if (order.paymentStatus !== "unpaid") return true; // আগেই process হয়েছে

  const query = new URLSearchParams({
    val_id: valId,
    store_id: config.sslStoreId,
    store_passwd: config.sslStorePassword,
    format: "json",
  });
  const res = await fetch(`${gateway}/validator/api/validationserverAPI.php?${query}`);
  const data = (await res.json()) as {
    status?: string;
    tran_id?: string;
    amount?: string;
    card_type?: string;
  };

  const valid =
    (data.status === "VALID" || data.status === "VALIDATED") &&
    data.tran_id === tranId &&
    Math.abs(Number(data.amount) - Number(order.totalAmount)) < 0.01;
  if (!valid) return false;

  await mongoose.connection.transaction(async (session) => {
    // শুধু একটা request এই order-কে claim করতে পারবে
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: "unpaid" },
      { status: "confirmed", paymentStatus: "paid" },
      { session, new: true }
    );
    if (!claimed) return;

    const batch = await Batch.findOneAndUpdate(
      {
        _id: order.batchId,
        status: "open",
        availableKg: { $gte: Number(order.quantityKg) },
      },
      { $inc: { availableKg: -Number(order.quantityKg) } },
      { session, new: true }
    );

    if (!batch) {
      await Order.updateOne(
        { _id: order._id },
        { status: "cancelled", paymentStatus: "refund_pending" },
        { session }
      );
    }

    const paymentDoc = new Payment(
      buildPaymentRecord(order, "VALID", {
        valId,
        cardType: data.card_type,
      })
    );
    await paymentDoc.save({ session });
  });

  return true;
};

export const failPayment = async (tranId: string, status: "FAILED" | "CANCELLED") => {
  const order = await Order.findOneAndUpdate(
    { tranId, status: "pending" },
    { status: "failed" },
    { new: true }
  );
  if (order) {
    await Payment.create(buildPaymentRecord(order, status));
  }
  return Order.findOne({ tranId });
};
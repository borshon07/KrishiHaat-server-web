import { randomBytes } from "node:crypto";
import { AppError } from "../../utils/AppError.js";
import { Batch } from "../batch/batch.model.js";
import { initPayment } from "../payment/payment.service.js";
import { User } from "../user/user.model.js";
import { Order } from "./order.model.js";

export const createOrder = async (email: string, body: Record<string, unknown>) => {
  const batch = await Batch.findById(String(body.batchId));
  if (!batch || batch.status !== "open") throw new AppError(400, "This batch is not open");
  if (batch.harvestDate <= new Date()) throw new AppError(400, "The harvest date has passed");

  const quantityKg = Number(body.quantityKg);
  if (!Number.isInteger(quantityKg) || quantityKg < batch.minOrderKg || quantityKg > batch.availableKg) {
    throw new AppError(400, `Order a whole number from ${batch.minOrderKg} to ${batch.availableKg} kg`);
  }

  const buyerPhone = String(body.phone ?? "").trim();
  const deliveryDistrict = String(body.district ?? "").trim();
  const deliveryAddress = String(body.address ?? "").trim();
  if (!buyerPhone || !deliveryDistrict || !deliveryAddress) {
    throw new AppError(400, "Phone, district and address are required");
  }

  const buyer = await User.findOne({ email });
  const order = await Order.create({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image,
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName,
    buyerName: String(buyer?.name ?? ""),
    buyerEmail: email,
    buyerPhone,
    deliveryDistrict,
    deliveryAddress,
    quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount: quantityKg * batch.pricePerKg + batch.deliveryCharge,
    tranId: `KH${randomBytes(12).toString("hex")}`,
  });

  try {
    return { url: await initPayment(order) };
  } catch (error) {
    await order.updateOne({ status: "failed" });
    throw error;
  }
};

export const getMyOrders = (email: string) => Order.find({ buyerEmail: email }).sort({ createdAt: -1 });

export const getMyOrder = (email: string, tranId: string) => Order.findOne({ buyerEmail: email, tranId });
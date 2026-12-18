import { AppError } from "../../utils/AppError.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";

const revenue = async (match: Record<string, unknown> = {}) => {
  const [row] = await Payment.aggregate([
    { $match: { ...match, status: "VALID" } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  return Number(row?.total ?? 0);
};

export const userStats = async (email: string) => {
  const paid = { $eq: ["$paymentStatus", "paid"] };
  const [row] = await Order.aggregate([
    { $match: { buyerEmail: email } },
    {
      $group: {
        _id: null,
        orders: { $sum: 1 },
        active: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0] } },
        kg: { $sum: { $cond: [paid, "$quantityKg", 0] } },
        spent: { $sum: { $cond: [paid, "$totalAmount", 0] } },
      },
    },
  ]);
  return { orders: row?.orders ?? 0, active: row?.active ?? 0, kg: row?.kg ?? 0, spent: row?.spent ?? 0 };
};

export const operatorStats = async (email: string) => {
  const [[row], totalRevenue] = await Promise.all([
    Batch.aggregate([
      { $match: { operatorEmail: email } },
      {
        $group: {
          _id: null,
          batches: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } },
          kg: { $sum: { $subtract: ["$totalKg", "$availableKg"] } },
        },
      },
    ]),
    revenue({ operatorEmail: email }),
  ]);
  return {
    batches: row?.batches ?? 0,
    open: row?.open ?? 0,
    kg: row?.kg ?? 0,
    revenue: totalRevenue,
  };
};

export const batchOrders = async (email: string, id: string) => {
  const batch = await Batch.findOne({ _id: id, operatorEmail: email });
  if (!batch) throw new AppError(404, "Batch not found");
  const [orders, batchRevenue] = await Promise.all([
    Order.find({ batchId: batch._id, paymentStatus: { $ne: "unpaid" } }).sort({ createdAt: -1 }),
    revenue({ batchId: batch._id }),
  ]);
  return { batch, orders, revenue: batchRevenue };
};

export const myPayments = (email: string) => Payment.find({ buyerEmail: email }).sort({ createdAt: -1 });

export const adminStats = async () => {
  const [users, operators, waiting, batches, total, chart] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "operator" }),
    User.countDocuments({ role: "operator", isVerified: { $ne: true } }),
    Batch.countDocuments(),
    revenue(),
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $lookup: { from: "batches", localField: "batchId", foreignField: "_id", as: "batch" } },
      { $unwind: "$batch" },
      { $group: { _id: "$batch.category", revenue: { $sum: "$amount" } } },
      { $project: { _id: 0, category: "$_id", revenue: 1 } },
      { $sort: { revenue: -1 } },
    ]),
  ]);
  return { users, operators, waiting, batches, revenue: total, chart };
};

export const adminBatches = () => Batch.find().sort({ createdAt: -1 });

export const adminPayments = async () => {
  const [payments, total] = await Promise.all([
    Payment.find().sort({ createdAt: -1 }),
    revenue(),
  ]);
  return { payments, revenue: total };
};
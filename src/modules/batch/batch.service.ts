import { AppError } from "../../utils/AppError.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { User } from "../user/user.model.js";
import { Batch } from "./batch.model.js";

type Body = Record<string, unknown>;

const transitions = {
  dispatched: { from: "open", orderFrom: "confirmed", orderUpdate: { status: "dispatched" } },
  cancelled: { from: "open", orderFrom: "confirmed", orderUpdate: { status: "cancelled", paymentStatus: "refund_pending" } },
  delivered: { from: "dispatched", orderFrom: "dispatched", orderUpdate: { status: "delivered" } },
} as const;

const sorts: Record<string, Record<string, 1 | -1>> = {
  latest: { createdAt: -1, _id: -1 },
  "price-asc": { pricePerKg: 1, _id: 1 },
  "price-desc": { pricePerKg: -1, _id: 1 },
  "harvest-soon": { harvestDate: 1, _id: 1 },
};

const parse = (body: Body) => {
  const data = {
    title: String(body.title ?? "").trim(),
    description: String(body.description ?? "").trim(),
    image: String(body.image ?? ""),
    district: String(body.district ?? ""),
    harvestDate: new Date(String(body.harvestDate)),
    totalKg: Number(body.totalKg),
    minOrderKg: Number(body.minOrderKg),
    pricePerKg: Number(body.pricePerKg),
    deliveryCharge: Number(body.deliveryCharge),
  };
  if (![data.totalKg, data.minOrderKg, data.pricePerKg, data.deliveryCharge].every((n) => n > 0)) {
    throw new AppError(400, "All numbers must be positive");
  }
  if (!Number.isInteger(data.totalKg) || !Number.isInteger(data.minOrderKg) || data.minOrderKg > data.totalKg) {
    throw new AppError(400, "Kg must be whole numbers, and minimum cannot exceed total");
  }
  if (!(data.harvestDate > new Date())) throw new AppError(400, "Harvest date must be in the future");
  return data;
};

export const getOpenBatches = async (q: Body) => {
  const page = Math.max(1, Math.floor(Number(q.page)) || 1);
  const limit = Math.min(50, Math.max(1, Math.floor(Number(q.limit)) || 9));
  const filter: Body = { status: "open" };

  if (q.search) {
    const safe = String(q.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safe, "i");
    filter.$or = [{ title: regex }, { cropName: regex }];
  }
  if (q.category) filter.category = String(q.category);
  if (q.district) filter.district = String(q.district);

  const sort = sorts[String(q.sort)] ?? sorts.latest;
  const [batches, total] = await Promise.all([
    Batch.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Batch.countDocuments(filter),
  ]);
  return { batches, total, page, totalPages: Math.ceil(total / limit) };
};

export const getBatch = (id: string) => Batch.findById(id);

export const getMyBatches = (email: string) =>
  Batch.find({ operatorEmail: email }).sort({ createdAt: -1 });

export const createBatch = async (email: string, body: Body) => {
  const crop = await Crop.findOne({ _id: body.cropId, isActive: true });
  if (!crop) throw new AppError(400, "Select an active crop");

  const operator = await User.findOne({ email });
  if (!operator?.name || !operator.farmName) {
    throw new AppError(400, "Operator name and farm name are required");
  }

  const data = parse(body);
  return Batch.create({
    ...data,
    availableKg: data.totalKg,
    cropId: crop._id,
    cropName: String(crop.name),
    category: String(crop.category),
    operatorName: String(operator.name),
    operatorEmail: email,
    farmName: String(operator.farmName),
  });
};

export const updateBatch = async (email: string, id: string, body: Body) => {
  const old = await Batch.findOne({ _id: id, operatorEmail: email });
  if (!old) throw new AppError(404, "Batch not found");

  const data = parse(body);
  const sold = old.totalKg - old.availableKg;
  if (data.totalKg < sold) throw new AppError(400, `Total kg cannot be below ${sold} (already sold)`);

  const updated = await Batch.findOneAndUpdate(
    { _id: id, status: "open", totalKg: old.totalKg, availableKg: { $gte: old.totalKg - data.totalKg } },
    { $set: data, $inc: { availableKg: data.totalKg - old.totalKg } },
    { returnDocument: "after" }
  );
  if (!updated) throw new AppError(409, "Only an open batch can be edited. Reload and try again.");
  return updated;
};

export const changeStatus = async (email: string, id: string, next: string) => {
  if (!Object.hasOwn(transitions, next)) throw new AppError(400, "Invalid status");
  const status = next as keyof typeof transitions;
  const rule = transitions[status];

  const batch = await Batch.findOneAndUpdate(
    { _id: id, operatorEmail: email, status: rule.from },
    { status },
    { returnDocument: "after" }
  );
  if (!batch) throw new AppError(409, "This status change is not allowed");

  await Order.updateMany({ batchId: batch._id, status: rule.orderFrom }, rule.orderUpdate);
  return batch;
};

export const deleteBatch = async (email: string, id: string) => {
  const batch = await Batch.findOne({ _id: id, operatorEmail: email });
  if (!batch) throw new AppError(404, "Batch not found");

  if (await Order.exists({ batchId: batch._id, paymentStatus: { $ne: "unpaid" } })) {
    throw new AppError(409, "This batch has paid orders and cannot be deleted");
  }
  await batch.deleteOne();
  return batch;
};
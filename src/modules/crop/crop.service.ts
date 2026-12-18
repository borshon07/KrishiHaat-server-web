import mongoose from "mongoose";
import { Crop } from "./crop.model.js";

export const getCrops = (activeOnly: boolean) =>
  Crop.find(activeOnly ? { isActive: true } : {}).sort({ name: 1 });

export const createCrop = (data: object) => Crop.create(data);

export const updateCrop = (id: string, data: object) =>
  Crop.findByIdAndUpdate(id, data, { returnDocument: "after", runValidators: true });

export const isCropUsed = (id: string) =>
  mongoose.connection
    .collection("batches")
    .countDocuments({ cropId: new mongoose.Types.ObjectId(id) });

export const deleteCrop = (id: string) => Crop.findByIdAndDelete(id);
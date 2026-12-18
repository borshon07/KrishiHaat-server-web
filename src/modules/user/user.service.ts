import { User } from "./user.model.js";

export const getUsers = () =>
  User.find()
    .select("name email image role district farmName isVerified createdAt")
    .sort({ createdAt: -1 });

export const setVerified = (id: string, isVerified: boolean) =>
  User.findOneAndUpdate({ _id: id, role: "operator" }, { isVerified }, { returnDocument: "after" });
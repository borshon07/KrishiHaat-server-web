import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as service from "./user.service.js";

export const list = async (_req: Request, res: Response) => {
  res.json({ success: true, data: await service.getUsers() });
};

export const verify = async (req: Request, res: Response) => {
  const user = await service.setVerified(String(req.params.id), req.body.isVerified === true);
  if (!user) throw new AppError(404, "Operator not found");
  res.json({ success: true, data: user });
};
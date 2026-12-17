import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as service from "./order.service.js";

export const create = async (req: Request, res: Response) => {
  const data = await service.createOrder(req.user!.email, req.body);
  res.status(201).json({ success: true, data });
};

export const mine = async (req: Request, res: Response) => {
  res.json({ success: true, data: await service.getMyOrders(req.user!.email) });
};

export const byTran = async (req: Request, res: Response) => {
  const order = await service.getMyOrder(req.user!.email, String(req.params.tranId));
  if (!order) throw new AppError(404, "Order not found");
  res.json({ success: true, data: order });
};
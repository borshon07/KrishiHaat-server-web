import type { Request, Response } from "express";
import * as service from "./dashboard.service.js";

const handle = (get: (req: Request) => PromiseLike<unknown>) => async (req: Request, res: Response) => {
  res.json({ success: true, data: await get(req) });
};

export const userStats = handle((req) => service.userStats(req.user!.email));
export const myPayments = handle((req) => service.myPayments(req.user!.email));
export const operatorStats = handle((req) => service.operatorStats(req.user!.email));
export const batchOrders = handle((req) => service.batchOrders(req.user!.email, String(req.params.id)));
export const adminStats = handle(() => service.adminStats());
export const adminBatches = handle(() => service.adminBatches());
export const adminPayments = handle(() => service.adminPayments());
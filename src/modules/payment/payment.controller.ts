import type { Request, Response } from "express";
import { config } from "../../config/index.js";
import * as service from "./payment.service.js";

const go = (res: Response, page: string, params: Record<string, string>) =>
  res.redirect(303, `${config.clientUrl}/payment/${page}?${new URLSearchParams(params)}`);

export const success = async (req: Request, res: Response) => {
  const tranId = await service.confirmPayment(String(req.query.session_id ?? ""));
  go(res, tranId ? "success" : "fail", { tran_id: tranId ?? "" });
};

export const cancel = async (req: Request, res: Response) => {
  const order = await service.cancelPayment(String(req.query.tran_id ?? ""));
  go(res, "cancel", { batch: order ? String(order.batchId) : "" });
};
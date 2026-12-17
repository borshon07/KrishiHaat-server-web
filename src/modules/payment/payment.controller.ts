import type { Request, Response } from "express";
import { config } from "../../config/index.js";
import * as service from "./payment.service.js";

const go = (res: Response, page: string, params: Record<string, string>) =>
  res.redirect(303, `${config.clientUrl}/payment/${page}?${new URLSearchParams(params)}`);

export const success = async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id ?? "");
  const ok = await service.confirmPayment(tranId, String(req.body?.val_id ?? ""));
  go(res, ok ? "success" : "fail", { tran_id: tranId });
};

const failed = (page: "fail" | "cancel", status: "FAILED" | "CANCELLED") =>
  async (req: Request, res: Response) => {
    const order = await service.failPayment(String(req.body?.tran_id ?? ""), status);
    go(res, page, { batch: order ? String(order.batchId) : "" });
  };

export const fail = failed("fail", "FAILED");
export const cancel = failed("cancel", "CANCELLED");
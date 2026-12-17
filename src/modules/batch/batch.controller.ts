import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as service from "./batch.service.js";

const send = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

export const list = async (req: Request, res: Response) => {
  send(res, await service.getOpenBatches(req.query));
};

export const mine = async (req: Request, res: Response) => {
  send(res, await service.getMyBatches(req.user!.email));
};

export const details = async (req: Request, res: Response) => {
  const batch = await service.getBatch(String(req.params.id));
  if (!batch) throw new AppError(404, "Batch not found");
  send(res, batch);
};

export const create = async (req: Request, res: Response) => {
  send(res, await service.createBatch(req.user!.email, req.body), 201);
};

export const update = async (req: Request, res: Response) => {
  send(res, await service.updateBatch(req.user!.email, String(req.params.id), req.body));
};

export const status = async (req: Request, res: Response) => {
  send(res, await service.changeStatus(req.user!.email, String(req.params.id), String(req.body.status)));
};

export const remove = async (req: Request, res: Response) => {
  send(res, await service.deleteBatch(req.user!.email, String(req.params.id)));
};
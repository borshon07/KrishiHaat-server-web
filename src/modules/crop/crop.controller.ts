import type { Request, Response } from "express";
import * as service from "./crop.service.js";

const send = (res: Response, data: unknown, status = 200) =>
  data
    ? res.status(status).json({ success: true, data })
    : res.status(404).json({ success: false, message: "Crop not found" });

export const list = async (req: Request, res: Response) => {
  send(res, await service.getCrops(req.query.active === "true"));
};

export const create = async (req: Request, res: Response) => {
  send(res, await service.createCrop(req.body), 201);
};

export const update = async (req: Request, res: Response) => {
  send(res, await service.updateCrop(String(req.params.id), req.body));
};

export const remove = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (await service.isCropUsed(id)) {
    return res.status(409).json({
      success: false,
      message: "Crop is used by a batch. Deactivate it instead.",
    });
  }
  send(res, await service.deleteCrop(id));
};
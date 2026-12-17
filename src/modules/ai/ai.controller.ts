import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as service from "./ai.service.js";

export const assistant = async (req: Request, res: Response) => {
  const question = String(req.body?.question ?? "").trim();
  if (!question || question.length > 500) throw new AppError(400, "Ask a question of up to 500 characters");
  res.json({ success: true, data: await service.ask(question) });
};
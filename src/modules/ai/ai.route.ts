import { Router } from "express";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";
import * as ai from "./ai.controller.js";

const router = Router();

router.post("/assistant", verifyToken, verifyUser, ai.assistant);

export default router;
import { Router } from "express";
import { verifyAdmin, verifyToken } from "../../middlewares/auth.js";
import * as user from "./user.controller.js";

const router = Router();

router.get("/", verifyToken, verifyAdmin, user.list);
router.patch("/:id/verify", verifyToken, verifyAdmin, user.verify);

export default router;
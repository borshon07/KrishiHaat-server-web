import { Router } from "express";
import { verifyAdmin, verifyToken } from "../../middlewares/auth.js";
import * as crop from "./crop.controller.js";

const router = Router();

router.get("/", crop.list);
router.post("/", verifyToken, verifyAdmin, crop.create);
router.patch("/:id", verifyToken, verifyAdmin, crop.update);
router.delete("/:id", verifyToken, verifyAdmin, crop.remove);

export default router;
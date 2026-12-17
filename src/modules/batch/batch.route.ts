import { Router } from "express";
import { verifyOperator, verifyToken, verifyVerifiedOperator } from "../../middlewares/auth.js";
import * as batch from "./batch.controller.js";

const router = Router();
const operator = [verifyToken, verifyVerifiedOperator];

router.get("/", batch.list);
router.get("/mine", verifyToken, verifyOperator, batch.mine);
router.get("/:id", batch.details);
router.post("/", operator, batch.create);
router.patch("/:id/status", operator, batch.status);
router.patch("/:id", operator, batch.update);
router.delete("/:id", operator, batch.remove);

export default router;
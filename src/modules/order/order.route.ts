import { Router } from "express";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";
import * as order from "./order.controller.js";

const router = Router();
const buyer = [verifyToken, verifyUser];

router.post("/", buyer, order.create);
router.get("/my", buyer, order.mine);
router.get("/tran/:tranId", buyer, order.byTran);

export default router;
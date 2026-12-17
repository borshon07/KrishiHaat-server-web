import { Router } from "express";
import { verifyAdmin, verifyOperator, verifyToken, verifyUser } from "../../middlewares/auth.js";
import * as c from "./dashboard.controller.js";

const router = Router();

router.get("/user/stats", verifyToken, verifyUser, c.userStats);
router.get("/payments/my", verifyToken, verifyUser, c.myPayments);
router.get("/operator/stats", verifyToken, verifyOperator, c.operatorStats);
router.get("/batches/:id/orders", verifyToken, verifyOperator, c.batchOrders);
router.get("/admin/stats", verifyToken, verifyAdmin, c.adminStats);
router.get("/admin/batches", verifyToken, verifyAdmin, c.adminBatches);
router.get("/admin/payments", verifyToken, verifyAdmin, c.adminPayments);

export default router;
import { Router } from "express";
import * as payment from "./payment.controller.js";

const router = Router();

router.get("/success", payment.success);
router.get("/cancel", payment.cancel);

export default router;
import { Router } from "express";
import * as payment from "./payment.controller.js";

const router = Router();

router.post("/success", payment.success);
router.post("/fail", payment.fail);
router.post("/cancel", payment.cancel);

export default router;
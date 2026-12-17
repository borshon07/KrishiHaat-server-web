import cors from "cors";
import express from "express";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import batchRoutes from "./modules/batch/batch.route.js";
import cropRoutes from "./modules/crop/crop.route.js";
import orderRoutes from "./modules/order/order.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import userRoutes from "./modules/user/user.route.js";
import dashboardRoutes from "./modules/dashboard/dashboard.route.js";
import aiRoutes from "./modules/ai/ai.route.js";

const app = express();

app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(async (_req, _res, next) => {
  await connectDB();
  next();
});

app.get("/", (_req, res) => {
  res.json({ success: true, message: "KrishiHaat server is running" });
});

app.use("/api/crops", cropRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/admin/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use(errorHandler);

export default app;
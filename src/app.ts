import cors from "cors";
import express from "express";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import aiRoutes from "./modules/ai/ai.route.js";
import batchRoutes from "./modules/batch/batch.route.js";
import cropRoutes from "./modules/crop/crop.route.js";
import dashboardRoutes from "./modules/dashboard/dashboard.route.js";
import orderRoutes from "./modules/order/order.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import userRoutes from "./modules/user/user.route.js";

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "https://krishi-haat-web.vercel.app",
  ...(config.clientUrl ? config.clientUrl.split(",").map((u) => u.trim()) : []),
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Not allowed by CORS: ${origin}`));
    },
    credentials: true,
    maxAge: 86400, // browser caches the preflight (OPTIONS) for 24h
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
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
app.use("/api", dashboardRoutes);

app.use(errorHandler);

export default app;
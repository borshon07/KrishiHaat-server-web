import cors from "cors";
import express from "express";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import cropRoutes from "./modules/crop/crop.route.js";
import batchRoutes from "./modules/batch/batch.route.js";
import userRoutes from "./modules/user/user.route.js";

const app = express();

app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/batches", batchRoutes);
app.use("/api/users", userRoutes);

app.use(async (_req, _res, next) => {
  await connectDB();
  next();
});

app.get("/", (_req, res) => {
  res.json({ success: true, message: "KrishiHaat server is running" });
});

app.use("/api/crops", cropRoutes);

app.use(errorHandler);

export default app;

import cors from "cors";
import express from "express";
import { config } from "./config/index.js";
import { connectDB } from "./config/db.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // SSLCommerz form data

app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

app.get("/", (_req, res) => {
  res.json({ success: true, message: "KrishiHaat server is running" });
});

app.use(errorHandler);

export default app;

import "dotenv/config";

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI as string,
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
};
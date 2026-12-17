import "dotenv/config";

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI as string,
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  serverUrl: process.env.SERVER_URL || "http://localhost:5000",
  sslStoreId: process.env.SSL_STORE_ID as string,
  sslStorePassword: process.env.SSL_STORE_PASSWORD as string,
};
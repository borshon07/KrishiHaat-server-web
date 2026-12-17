import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { config } from "../config/index.js";
import { User } from "../modules/user/user.model.js";

declare global {
  namespace Express {
    interface Request { user?: { email: string } }
  }
}

const jwks = createRemoteJWKSet(new URL(`${config.clientUrl}/api/auth/jwks`));

export const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(" ")[1];
  try {
    if (!token) throw new Error("No token");
    const { payload } = await jwtVerify(token, jwks, {
      issuer: config.clientUrl,
      audience: config.clientUrl,
    });
    req.user = { email: String(payload.email) };
    next();
  } catch {
    res.status(401).json({ success: false, message: "Unauthorized" });
  }
};

const requireRole = (role: string, mustBeVerified = false) =>
  async (req: Request, res: Response, next: NextFunction) => {
    const user = await User.findOne({ email: req.user?.email });
    if (user?.role !== role || (mustBeVerified && !user.isVerified)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    next();
  };

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyVerifiedOperator = requireRole("operator", true);
export const verifyAdmin = requireRole("admin");
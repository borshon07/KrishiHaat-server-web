import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { config } from "../config/index.js";
import { User } from "../modules/user/user.model.js";

type AppRole = "user" | "operator" | "admin";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id?: string;
        email: string;
        role?: AppRole;
        isVerified?: boolean;
      };
    }
  }
}

const baseUrl = config.clientUrl.replace(/\/+$/, "");
const jwks = createRemoteJWKSet(new URL(`${baseUrl}/api/auth/jwks`), {
  cooldownDuration: 30_000,
});

function extractBearerToken(header?: string): string | null {
  if (!header) return null;
  const [scheme, token] = header.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: baseUrl,
      audience: baseUrl,
    });

    const email = typeof payload.email === "string" ? payload.email.trim() : "";
    if (!email) {
      return res.status(401).json({ success: false, message: "Invalid token payload" });
    }

    req.user = {
      id: typeof payload.sub === "string" ? payload.sub : undefined,
      email,
    };
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }
};

const requireRole = (role: AppRole, mustBeVerified = false) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const email = req.user?.email;
      if (!email) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      const user = await User.findOne({ email }).select("_id role isVerified").lean();
      if (!user) {
        return res.status(403).json({ success: false, message: "Forbidden" });
      }

      if (user.role !== role || (mustBeVerified && !user.isVerified)) {
        return res.status(403).json({ success: false, message: "Forbidden" });
      }

      req.user = {
        id: String(user._id),
        email,
        role: user.role as AppRole,
        isVerified: Boolean(user.isVerified),
      };

      return next();
    } catch {
      return res.status(500).json({ success: false, message: "Authorization check failed" });
    }
  };

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyVerifiedOperator = requireRole("operator", true);
export const verifyAdmin = requireRole("admin");
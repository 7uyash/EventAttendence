import { Request, Response, NextFunction } from "express";
import { verifyJwt, JwtPayload } from "../utils/jwt";

export interface AuthenticatedRequest extends Request {
  admin?: JwtPayload;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.token || (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : undefined);
  if (!token) return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Auth required" } });

  const payload = verifyJwt(token);
  if (!payload) return res.status(401).json({ error: { code: "INVALID_TOKEN", message: "Invalid or expired token" } });

  req.admin = payload;
  next();
}



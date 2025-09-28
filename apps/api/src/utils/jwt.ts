import jwt, { SignOptions, Secret } from "jsonwebtoken";

export interface JwtPayload {
  sub: string; // admin id
  username: string;
  role: string;
}

const DEFAULT_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function signJwt(payload: JwtPayload, expiresIn: number = DEFAULT_EXPIRY_SECONDS): string {
  const secret = process.env.JWT_SECRET as Secret | undefined;
  if (!secret) throw new Error("JWT_SECRET not configured");
  const options: SignOptions = { expiresIn };
  return jwt.sign(payload, secret, options);
}

export function verifyJwt(token: string): JwtPayload | null {
  try {
    const secret = process.env.JWT_SECRET as Secret | undefined;
    if (!secret) throw new Error("JWT_SECRET not configured");
    return jwt.verify(token, secret) as JwtPayload;
  } catch {
    return null;
  }
}

export function cookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true as const,
    secure: isProd,
    sameSite: (isProd ? "strict" : "lax") as "strict" | "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  };
}



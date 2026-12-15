import type { NextFunction, Request, Response } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema/index.js";
import { unauthorized, forbidden } from "../lib/errors.js";
import { verifyAccessToken } from "../lib/tokens.js";

export type AuthUser = { id: string; role: "admin" | "teacher" | "student"; sessionId: string };

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : req.cookies?.access_token;
  if (!token) return next(unauthorized());
  try {
    const payload = verifyAccessToken(token);
    const [session] = await db
      .select({ id: sessions.id, revokedAt: sessions.revokedAt, expiresAt: sessions.expiresAt, userId: sessions.userId })
      .from(sessions)
      .where(and(eq(sessions.id, payload.sid), eq(sessions.userId, payload.sub), isNull(sessions.revokedAt)))
      .limit(1);
    if (!session || session.expiresAt < new Date()) return next(unauthorized());
    const [user] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
    if (!user || user.status !== "active") return next(forbidden("Account is not active"));
    req.auth = { id: user.id, role: user.role, sessionId: session.id };
    next();
  } catch {
    next(unauthorized());
  }
}

export function requireRole(...roles: AuthUser["role"][]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth || !roles.includes(req.auth.role)) return next(forbidden());
    next();
  };
}

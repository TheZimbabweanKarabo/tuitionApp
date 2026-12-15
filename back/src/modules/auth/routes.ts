import { Router } from "express";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../db/index.js";
import { adminProfiles, sessions, studentProfiles, teacherProfiles, users } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { badRequest, forbidden, unauthorized } from "../../lib/errors.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { hashToken, newJti, signAccessToken, signRefreshToken, verifyRefreshToken } from "../../lib/tokens.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";

export const authRouter = Router();

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) });

function sessionExpiry(days = 7) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function profileForUser(userId: string, role: "admin" | "teacher" | "student") {
  if (role === "admin") return (await db.select().from(adminProfiles).where(eq(adminProfiles.userId, userId)).limit(1))[0] ?? null;
  if (role === "teacher") return (await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, userId)).limit(1))[0] ?? null;
  return (await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId)).limit(1))[0] ?? null;
}

async function issueTokens(user: { id: string; role: "admin" | "teacher" | "student" }, req: any) {
  const jti = newJti();
  const refreshToken = signRefreshToken({ sub: user.id, role: user.role, sid: jti, jti });
  const accessToken = signAccessToken({ sub: user.id, role: user.role, sid: jti });
  await db.insert(sessions).values({
    id: jti,
    userId: user.id,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: sessionExpiry(7),
    userAgent: req.headers["user-agent"],
    ipAddress: req.ip
  });
  return { accessToken, refreshToken };
}

authRouter.post("/login", validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  if (!user || !(await verifyPassword(password, user.passwordHash))) throw unauthorized("Invalid email or password");
  if (user.status !== "active") throw forbidden("Account is closed or archived");
  const tokens = await issueTokens(user, req);
  res.json({ user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, status: user.status }, ...tokens });
}));

authRouter.post("/refresh", asyncHandler(async (req, res) => {
  const token = (req.body?.refreshToken as string | undefined) ?? req.cookies?.refresh_token;
  if (!token) throw unauthorized();
  const payload = verifyRefreshToken(token);
  const [session] = await db.select().from(sessions).where(and(eq(sessions.id, payload.sid), isNull(sessions.revokedAt))).limit(1);
  if (!session || session.refreshTokenHash !== hashToken(token) || session.expiresAt < new Date()) throw unauthorized();
  const [user] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
  if (!user || user.status !== "active") throw forbidden("Account is closed or archived");
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, session.id));
  const tokens = await issueTokens(user, req);
  res.json(tokens);
}));

authRouter.post("/logout", requireAuth, asyncHandler(async (req, res) => {
  if (req.auth?.sessionId) await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, req.auth.sessionId));
  res.status(204).send();
}));

authRouter.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const [user] = await db.select().from(users).where(eq(users.id, req.auth!.id)).limit(1);
  if (!user) throw unauthorized();
  const profile = await profileForUser(user.id, user.role);
  res.json({ user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, status: user.status }, profile });
}));

authRouter.post("/change-password", requireAuth, validate(changePasswordSchema), asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
  const [user] = await db.select().from(users).where(eq(users.id, req.auth!.id)).limit(1);
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) throw badRequest("Current password is incorrect");
  await db.update(users).set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date() }).where(eq(users.id, user.id));
  await db.update(sessions).set({ revokedAt: new Date() }).where(and(eq(sessions.userId, user.id), isNull(sessions.revokedAt)));
  res.status(204).send();
}));

import jwt, { type SignOptions } from "jsonwebtoken";
import crypto from "node:crypto";
import { env } from "../config/env.js";

export type AccessPayload = { sub: string; role: "admin" | "teacher" | "student"; sid: string };

const accessOpts: SignOptions = { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"] };
const refreshOpts: SignOptions = { expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"] };

export const signAccessToken = (payload: AccessPayload) =>
  jwt.sign(payload, env.JWT_ACCESS_SECRET, accessOpts);

export const signRefreshToken = (payload: AccessPayload & { jti: string }) =>
  jwt.sign(payload, env.JWT_REFRESH_SECRET, refreshOpts);

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload & jwt.JwtPayload;

export const verifyRefreshToken = (token: string) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET) as AccessPayload & { jti: string } & jwt.JwtPayload;

export const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");
export const newJti = () => crypto.randomUUID();

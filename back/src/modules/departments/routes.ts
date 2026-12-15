import { Router } from "express";
import { and, eq, ilike } from "drizzle-orm";
import { z } from "zod";
import { param } from "../../lib/params.js";
import { db } from "../../db/index.js";
import { departments } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { notFound } from "../../lib/errors.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";

export const departmentsRouter = Router();
const schema = z.object({ name: z.string().min(1), code: z.string().min(1), description: z.string().optional().nullable() });

departmentsRouter.use(requireAuth);

departmentsRouter.get("/", asyncHandler(async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : undefined;
  const rows = await db.select().from(departments).where(q ? ilike(departments.name, `%${q}%`) : undefined).orderBy(departments.name);
  res.json({ items: rows });
}));

departmentsRouter.post("/", requireRole("admin"), asyncHandler(async (req, res) => {
  const input = schema.parse(req.body);
  const [row] = await db.insert(departments).values({ ...input, description: input.description ?? null }).returning();
  res.status(201).json({ department: row });
}));

departmentsRouter.patch("/:id", requireRole("admin"), asyncHandler(async (req, res) => {
  const input = schema.partial().parse(req.body);
  const [row] = await db.update(departments).set({ ...input, updatedAt: new Date() }).where(eq(departments.id, param(req.params.id))).returning();
  if (!row) throw notFound("Department not found");
  res.json({ department: row });
}));

departmentsRouter.delete("/:id", requireRole("admin"), asyncHandler(async (req, res) => {
  const [row] = await db.delete(departments).where(eq(departments.id, param(req.params.id))).returning({ id: departments.id });
  if (!row) throw notFound("Department not found");
  res.status(204).send();
}));

import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { activityLogs } from "../../db/schema/index.js";
import { asyncHandler } from "../../lib/async-handler.js";
import { requireAuth } from "../../middleware/auth.js";
import { assertCanViewInstance } from "../../lib/access.js";
import { param } from "../../lib/params.js";

export const activityRouter = Router();
activityRouter.use(requireAuth);

activityRouter.get("/instances/:id/activity", asyncHandler(async (req, res) => {
  await assertCanViewInstance(param(req.params.id), req.auth!);
  const items = await db.select().from(activityLogs)
    .where(eq(activityLogs.instanceId, param(req.params.id)))
    .orderBy(desc(activityLogs.createdAt))
    .limit(50);
  res.json({ items });
}));

activityRouter.get("/me/activity", asyncHandler(async (req, res) => {
  const items = await db.select().from(activityLogs)
    .where(eq(activityLogs.actorUserId, req.auth!.id))
    .orderBy(desc(activityLogs.createdAt))
    .limit(50);
  res.json({ items });
}));

import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./modules/auth/routes.js";
import { usersRouter } from "./modules/users/routes.js";
import { departmentsRouter } from "./modules/departments/routes.js";
import { subjectsRouter } from "./modules/subjects/routes.js";
import { enrollmentsRouter } from "./modules/enrollments/routes.js";
import { contentRouter } from "./modules/content/routes.js";
import { assessmentsRouter } from "./modules/assessments/routes.js";
import { attendanceRouter } from "./modules/attendance/routes.js";
import { announcementsRouter } from "./modules/announcements/routes.js";
import { reportsRouter } from "./modules/reports/routes.js";
import { dashboardRouter } from "./modules/dashboard/routes.js";
import { activityRouter } from "./modules/activity/routes.js";
import { workspaceRouter } from "./modules/workspace/routes.js";

export const app = express();

const allowedOrigins = new Set(
  env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
);
if (env.NODE_ENV === "development") {
  for (const origin of [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8081",
    "http://127.0.0.1:8081"
  ]) {
    allowedOrigins.add(origin);
  }
}

app.use(helmet());
app.use(cors(/*{
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    callback(null, false);
  },
  credentials: true
}*/));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/departments", departmentsRouter);
app.use("/api/subjects", subjectsRouter);
app.use("/api", enrollmentsRouter);
app.use("/api", contentRouter);
app.use("/api", assessmentsRouter);
app.use("/api", attendanceRouter);
app.use("/api", announcementsRouter);
app.use("/api", reportsRouter);
app.use("/api", dashboardRouter);
app.use("/api", activityRouter);
app.use("/api/workspace", workspaceRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

app.use(errorHandler);

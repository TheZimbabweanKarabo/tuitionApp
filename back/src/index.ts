import { app } from "./app.js";
import { env } from "./config/env.js";

export const viteNodeApp = app;

const isProduction = process.env.NODE_ENV === "production";
const entry = process.argv[1] ?? "";
const isDirectRun =
  entry.endsWith("index.cjs") ||
  entry.endsWith("index.js") ||
  entry.endsWith("server.cjs") ||
  entry.endsWith("server.js");

if (isProduction || isDirectRun) {
  app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${env.PORT}`);
  });
}

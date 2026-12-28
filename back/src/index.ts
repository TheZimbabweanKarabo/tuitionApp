import { app } from "./app.js";
import { env } from "./config/env.js";

export const viteNodeApp = app;

const nodeEnv = process.env["NODE_ENV"];
if (nodeEnv === "production") {
  app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${env.PORT}`);
  });
}

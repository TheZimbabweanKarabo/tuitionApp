import { app } from "./app.js";
import { env } from "./config/env.js";

export const viteNodeApp = app;

if (import.meta.env.PROD) {
  app.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });
}

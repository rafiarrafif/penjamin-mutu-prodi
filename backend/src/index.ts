import { router } from "./router";

const app = router
  .get("/", () => "Hello Elysia")
  .listen(process.env.APP_PORT || 3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`,
);

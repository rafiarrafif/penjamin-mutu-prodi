import { router } from "./router";
import { RecoverStaleScoringJobsService } from "./modules/scoring/services/recoverStaleScoringJobs.service";

try {
  const recovered = await RecoverStaleScoringJobsService.execute();
  console.log(`Recovered stale scoring jobs: ${recovered}`);
} catch (error) {
  console.error("Failed to recover stale scoring jobs:", error);
}

const app = router
  .get("/", () => "Hello Elysia")
  .listen(process.env.APP_PORT || 3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`,
);

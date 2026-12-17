import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { AchievementTracerDataController } from "./controllers/achievementTracerData.controller";
import { achievementTracerDataDocumentation } from "./documentations/achievementTracerData.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

export const achievementsTracerRouter = new Elysia({
  name: "achievementstracer.router",
  prefix: "/miniworld/achievements",
})
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post(
    "/records/getalllist",
    (context) => AchievementTracerDataController.achievements(context),
    { detail: achievementTracerDataDocumentation },
  )
  .post(
    "/tracer/getalllist",
    (context) => AchievementTracerDataController.tracer(context),
    { detail: achievementTracerDataDocumentation },
  )
  .post(
    "/partnerships/getalllist",
    (context) => AchievementTracerDataController.partnerships(context),
    { detail: achievementTracerDataDocumentation },
  );

import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { CommunityServiceDataController } from "./controllers/communityServiceData.controller";
import { communityServiceDataDocumentation } from "./documentations/communityServiceData.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

export const communityServiceRouter = new Elysia({
  name: "communityservice.router",
  prefix: "/miniworld/communityservice",
})
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post(
    "/projects/getalllist",
    (context) => CommunityServiceDataController.projects(context),
    { detail: communityServiceDataDocumentation },
  )
  .post(
    "/students/getlist",
    (context) => CommunityServiceDataController.students(context),
    { detail: communityServiceDataDocumentation },
  );

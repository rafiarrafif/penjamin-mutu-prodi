import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { ResearchDataController } from "./controllers/researchData.controller";
import { researchDataDocumentation } from "./documentations/researchData.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

export const researchRouter = new Elysia({
  name: "research.router",
  prefix: "/miniworld/research",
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
    (context) => ResearchDataController.projects(context),
    { detail: researchDataDocumentation },
  )
  .post(
    "/students/getlist",
    (context) => ResearchDataController.students(context),
    { detail: researchDataDocumentation },
  );

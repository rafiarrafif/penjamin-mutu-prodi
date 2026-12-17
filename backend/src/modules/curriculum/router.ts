import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { CurriculumDataController } from "./controllers/curriculumData.controller";
import { curriculumDataDocumentation } from "./documentations/curriculumData.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);
export const curriculumRouter = new Elysia({
  name: "curriculum.router",
  prefix: "/miniworld/curriculum",
})
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post(
    "/courses/getalllist",
    (context) => CurriculumDataController.courses(context),
    { detail: curriculumDataDocumentation },
  )
  .post(
    "/learningoutcomes/getalllist",
    (context) => CurriculumDataController.learningOutcomes(context),
    { detail: curriculumDataDocumentation },
  );

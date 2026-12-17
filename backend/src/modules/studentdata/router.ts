import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { requireRoles } from "../../middlewares/requireRole.middleware";
import { prisma } from "../../utils/prisma";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { StudentDataController } from "./controllers/studentData.controller";
import {
  studentCohortsDocumentation,
  studentOutcomesDocumentation,
} from "./documentations/studentData.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);
const read = new Elysia({ name: "studentdata.read" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post(
    "/students/cohorts/getalllist",
    (context) => StudentDataController.cohorts(context),
    { detail: studentCohortsDocumentation },
  )
  .post(
    "/students/outcomes/getalllist",
    (context) => StudentDataController.outcomes(context),
    { detail: studentOutcomesDocumentation },
  );
const write = new Elysia({ name: "studentdata.write" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["admin", "director"], active))
  .post(
    "/students/cohorts/",
    (context) => StudentDataController.cohorts(context),
    { detail: studentCohortsDocumentation },
  )
  .post(
    "/students/outcomes/",
    (context) => StudentDataController.outcomes(context),
    { detail: studentOutcomesDocumentation },
  );
export const studentDataRouter = new Elysia({
  name: "studentdata.router",
  prefix: "/miniworld",
})
  .use(read)
  .use(write);

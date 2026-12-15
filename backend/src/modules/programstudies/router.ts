import { Elysia } from "elysia";
import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { AppendActionLogRepository } from "../logs/repositories/appendActionLog.repository";
import { AppendActionLogService } from "../logs/services/appendActionLog.service";

import { CreateProgramStudyController } from "./controllers/createProgramStudy.controller";
import { EditProgramStudyController } from "./controllers/editProgramStudy.controller";
import { DeleteProgramStudyController } from "./controllers/deleteProgramStudy.controller";
import { PurgeProgramStudyController } from "./controllers/purgeProgramStudy.controller";
import { GetAllProgramStudiesController } from "./controllers/getAllProgramStudies.controller";
import { GetDeletedProgramStudiesController } from "./controllers/getDeletedProgramStudies.controller";
import { GetSpecificProgramStudyController } from "./controllers/getSpecificProgramStudy.controller";

import { createProgramStudyDocumentation } from "./documentations/createProgramStudy.documentation";
import { editProgramStudyDocumentation } from "./documentations/editProgramStudy.documentation";
import { deleteProgramStudyDocumentation } from "./documentations/deleteProgramStudy.documentation";
import { purgeProgramStudyDocumentation } from "./documentations/purgeProgramStudy.documentation";
import { getAllProgramStudiesDocumentation } from "./documentations/getAllProgramStudies.documentation";
import { getDeletedProgramStudiesDocumentation } from "./documentations/getDeletedProgramStudies.documentation";
import { getSpecificProgramStudyDocumentation } from "./documentations/getSpecificProgramStudy.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);
const actionLogService = new AppendActionLogService(
  new AppendActionLogRepository(prisma),
);

const programStudiesReadRouter = new Elysia({ name: "programstudies.read" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      activeSessionService,
    ),
  )
  .post(
    "/getalllist",
    (context) => GetAllProgramStudiesController.handle(context),
    { detail: getAllProgramStudiesDocumentation },
  )
  .post(
    "/getspecific",
    (context) => GetSpecificProgramStudyController.handle(context),
    { detail: getSpecificProgramStudyDocumentation },
  );

const programStudiesWriteRouter = new Elysia({ name: "programstudies.write" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["admin", "director"], activeSessionService))
  .post(
    "/",
    (context) => CreateProgramStudyController.handle(context, actionLogService),
    { detail: createProgramStudyDocumentation },
  )
  .post(
    "/edit",
    (context) => EditProgramStudyController.handle(context, actionLogService),
    { detail: editProgramStudyDocumentation },
  )
  .post(
    "/delete",
    (context) => DeleteProgramStudyController.handle(context, actionLogService),
    { detail: deleteProgramStudyDocumentation },
  )
  .post(
    "/getdeleted",
    (context) => GetDeletedProgramStudiesController.handle(context),
    { detail: getDeletedProgramStudiesDocumentation },
  );

const programStudiesPurgeRouter = new Elysia({ name: "programstudies.purge" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["director"], activeSessionService))
  .post(
    "/purge",
    (context) => PurgeProgramStudyController.handle(context, actionLogService),
    { detail: purgeProgramStudyDocumentation },
  );

export const programStudiesRouter = new Elysia({
  name: "programstudies.router",
  prefix: "/programstudies",
})
  .use(programStudiesReadRouter)
  .use(programStudiesWriteRouter)
  .use(programStudiesPurgeRouter);

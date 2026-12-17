import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { requireRoles } from "../../middlewares/requireRole.middleware";
import { prisma } from "../../utils/prisma";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { CreateLecturerController } from "./controllers/createLecturer.controller";
import { DeleteLecturerController } from "./controllers/deleteLecturer.controller";
import { EditLecturerController } from "./controllers/editLecturer.controller";
import { GetSpecificLecturerController } from "./controllers/getSpecificLecturer.controller";
import { ListLecturersController } from "./controllers/listLecturers.controller";
import { createLecturerDocumentation } from "./documentations/createLecturer.documentation";
import { deleteLecturerDocumentation } from "./documentations/deleteLecturer.documentation";
import { editLecturerDocumentation } from "./documentations/editLecturer.documentation";
import { getSpecificLecturerDocumentation } from "./documentations/getSpecificLecturer.documentation";
import { listLecturersDocumentation } from "./documentations/listLecturers.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");
const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

const readRouter = new Elysia({ name: "lecturerdata.read" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      activeSessionService,
    ),
  )
  .post(
    "/lecturers/getalllist",
    (context) => ListLecturersController.handle(context),
    { detail: listLecturersDocumentation },
  )
  .post(
    "/lecturers/getspecific",
    (context) => GetSpecificLecturerController.handle(context),
    { detail: getSpecificLecturerDocumentation },
  );

const writeRouter = new Elysia({ name: "lecturerdata.write" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["admin", "director"], activeSessionService))
  .post("/lecturers/", (context) => CreateLecturerController.handle(context), {
    detail: createLecturerDocumentation,
  })
  .post(
    "/lecturers/edit",
    (context) => EditLecturerController.handle(context),
    { detail: editLecturerDocumentation },
  )
  .post(
    "/lecturers/delete",
    (context) => DeleteLecturerController.handle(context),
    { detail: deleteLecturerDocumentation },
  );

export const lecturerDataRouter = new Elysia({
  name: "lecturerdata.router",
  prefix: "/miniworld",
})
  .use(readRouter)
  .use(writeRouter);

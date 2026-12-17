import { Elysia } from "elysia";
import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { SubmissionController } from "./controllers/submission.controller";
import {
  createSubmissionDocumentation,
  listSubmissionDocumentation,
} from "./documentations/submission.documentation";
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");
const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);
const read = new Elysia({ name: "submissions.read" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post(
    "/submissions/getalllist",
    (context) => SubmissionController.list(context),
    { detail: listSubmissionDocumentation },
  );
const write = new Elysia({ name: "submissions.write" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post("/submissions/", (context) => SubmissionController.create(context), {
    detail: createSubmissionDocumentation,
  });
export const submissionsRouter = new Elysia({ name: "submissions.router" })
  .use(read)
  .use(write);

import { Elysia } from "elysia";
import { jwt } from "@elysia/jwt";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { prisma } from "../../utils/prisma";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { CreateSubmissionController } from "./controllers/createSubmission.controller";
import { GetAllSubmissionsController } from "./controllers/getAllSubmissions.controller";
import { GetSpecificSubmissionController } from "./controllers/getSpecificSubmission.controller";
import { GetSubmissionHistoryController } from "./controllers/getSubmissionHistory.controller";
import { ReviewSubmissionController } from "./controllers/reviewSubmission.controller";
import { createSubmissionDocumentation } from "./documentations/createSubmission.documentation";
import { getAllSubmissionsDocumentation } from "./documentations/getAllSubmissions.documentation";
import { getSpecificSubmissionDocumentation } from "./documentations/getSpecificSubmission.documentation";
import { getSubmissionHistoryDocumentation } from "./documentations/getSubmissionHistory.documentation";
import { reviewSubmissionDocumentation } from "./documentations/reviewSubmission.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

export const submissionsRouter = new Elysia({ name: "submissions" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      activeSessionService,
    ),
  )
  .post(
    "/submissions/",
    (context) => CreateSubmissionController.handle(context),
    { detail: createSubmissionDocumentation },
  )
  .post(
    "/submissions/getalllist",
    (context) => GetAllSubmissionsController.handle(context),
    { detail: getAllSubmissionsDocumentation },
  )
  .post(
    "/submissions/getspecific",
    (context) => GetSpecificSubmissionController.handle(context),
    { detail: getSpecificSubmissionDocumentation },
  )
  .post(
    "/submissions/history",
    (context) => GetSubmissionHistoryController.handle(context),
    { detail: getSubmissionHistoryDocumentation },
  )
  .derive(requireRoles(["admin", "director"], activeSessionService))
  .post(
    "/submissions/review",
    (context) => ReviewSubmissionController.handle(context),
    { detail: reviewSubmissionDocumentation },
  );

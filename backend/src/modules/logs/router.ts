import { Elysia } from "elysia";
import { jwt } from "@elysia/jwt";
import "dotenv/config";
import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { GetAllActionLogsController } from "./controllers/getAllActionLogs.controller";
import { getAllActionLogsDocumentation } from "./documentations/getAllActionLogs.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

export const logsRouter = new Elysia({ name: "logs" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      activeSessionService,
    ),
  )
  .post(
    "/logs/actions/getall",
    (context) => GetAllActionLogsController.handle(context),
    { detail: getAllActionLogsDocumentation },
  );

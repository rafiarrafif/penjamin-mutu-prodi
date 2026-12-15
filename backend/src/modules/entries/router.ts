import { Elysia } from "elysia";
import { jwt } from "@elysia/jwt";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { prisma } from "../../utils/prisma";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { DownloadEntryController } from "./controllers/downloadEntry.controller";
import { SetEntrySecretController } from "./controllers/setEntrySecret.controller";
import { downloadEntryDocumentation } from "./documentations/downloadEntry.documentation";
import { setEntrySecretDocumentation } from "./documentations/setEntrySecret.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

const entriesReadRouter = new Elysia({ name: "entries.read" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      activeSessionService,
    ),
  )
  .post(
    "/entries/download",
    (context) => DownloadEntryController.handle(context),
    { detail: downloadEntryDocumentation },
  );

const entriesWriteRouter = new Elysia({ name: "entries.write" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["admin", "director"], activeSessionService))
  .post(
    "/entries/setsecret",
    (context) => SetEntrySecretController.handle(context),
    { detail: setEntrySecretDocumentation },
  );

export const entriesRouter = new Elysia({ name: "entries" })
  .use(entriesReadRouter)
  .use(entriesWriteRouter);

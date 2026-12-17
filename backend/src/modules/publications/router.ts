import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { Elysia } from "elysia";

import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { PublicationDataController } from "./controllers/publicationData.controller";
import { publicationDataDocumentation } from "./documentations/publicationData.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const active = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);
export const publicationsRouter = new Elysia({
  name: "publications.router",
  prefix: "/miniworld/publications",
})
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      active,
    ),
  )
  .post(
    "/getalllist",
    (context) => PublicationDataController.publications(context),
    { detail: publicationDataDocumentation },
  )
  .post(
    "/ipoutputs/getalllist",
    (context) => PublicationDataController.ipOutputs(context),
    { detail: publicationDataDocumentation },
  );

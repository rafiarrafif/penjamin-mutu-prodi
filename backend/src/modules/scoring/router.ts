import { Elysia } from "elysia";
import "dotenv/config";
import { jwt } from "@elysia/jwt";
import {
  requireRoleMiddleware,
  requireRoles,
} from "../../middlewares/requireRole.middleware";
import { prisma } from "../../utils/prisma";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";

import { CreateScoringMethodController } from "./controllers/createScoringMethod.controller";
import { createScoringMethodDocumentation } from "./documentations/createScoringMethod.documentation";
import { GetScoringMethodListController } from "./controllers/getScoringMethodList.controller";
import { getScoringMethodListDocumentation } from "./documentations/getScoringMethodList.documentation";
import { GetScoringMethodDetailController } from "./controllers/getScoringMethodDetail.controller";
import { getScoringMethodDetailDocumentation } from "./documentations/getScoringMethodDetail.documentation";
import { EditScoringMethodController } from "./controllers/editScoringMethod.controller";
import { editScoringMethodDocumentation } from "./documentations/editScoringMethod.documentation";
import { DeleteScoringMethodController } from "./controllers/deleteScoringMethod.controller";
import { deleteScoringMethodDocumentation } from "./documentations/deleteScoringMethod.documentation";
import { CalculateScoringResultController } from "./controllers/calculateScoringResult.controller";
import { calculateScoringResultDocumentation } from "./documentations/calculateScoringResult.documentation";
import { AbortScoringResultController } from "./controllers/abortScoringResult.controller";
import { abortScoringResultDocumentation } from "./documentations/abortScoringResult.documentation";
import { GetScoringResultListController } from "./controllers/getScoringResultList.controller";
import { getScoringResultListDocumentation } from "./documentations/getScoringResultList.documentation";
import { GetScoringResultDetailController } from "./controllers/getScoringResultDetail.controller";
import { getScoringResultDetailDocumentation } from "./documentations/getScoringResultDetail.documentation";
import { CreateManualScoringResultController } from "./controllers/createManualScoringResult.controller";
import { createManualScoringResultDocumentation } from "./documentations/createManualScoringResult.documentation";
import { EditManualScoringResultController } from "./controllers/editManualScoringResult.controller";
import { editManualScoringResultDocumentation } from "./documentations/editManualScoringResult.documentation";
import { DeleteScoringResultController } from "./controllers/deleteScoringResult.controller";
import { deleteScoringResultDocumentation } from "./documentations/deleteScoringResult.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");
const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

const scoringReadRouter = new Elysia({ name: "scoring.read" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoleMiddleware("lecturer", activeSessionService))
  .post(
    "/scoring/methods/getalllist",
    (context) => GetScoringMethodListController.handle(context),
    { detail: getScoringMethodListDocumentation },
  )
  .post(
    "/scoring/methods/getspecific",
    (context) => GetScoringMethodDetailController.handle(context),
    { detail: getScoringMethodDetailDocumentation },
  )
  .post(
    "/scoring/results/getalllist",
    (context) => GetScoringResultListController.handle(context),
    { detail: getScoringResultListDocumentation },
  )
  .post(
    "/scoring/results/getspecific",
    (context) => GetScoringResultDetailController.handle(context),
    { detail: getScoringResultDetailDocumentation },
  );

const scoringMethodWriteRouter = new Elysia({ name: "scoring.method.write" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["admin", "director", "lecturer"], activeSessionService))
  .post(
    "/scoring/methods/",
    (context) => CreateScoringMethodController.handle(context),
    { detail: createScoringMethodDocumentation },
  )
  .post(
    "/scoring/methods/edit",
    (context) => EditScoringMethodController.handle(context),
    { detail: editScoringMethodDocumentation },
  )
  .post(
    "/scoring/methods/delete",
    (context) => DeleteScoringMethodController.handle(context),
    { detail: deleteScoringMethodDocumentation },
  );

const scoringJobRouter = new Elysia({ name: "scoring.job" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["lecturer", "admin", "director"], activeSessionService))
  .post(
    "/scoring/results/calculate",
    (context) => CalculateScoringResultController.handle(context),
    { detail: calculateScoringResultDocumentation },
  )
  .post(
    "/scoring/results/abort",
    (context) => AbortScoringResultController.handle(context),
    { detail: abortScoringResultDocumentation },
  );

const manualScoringRouter = new Elysia({ name: "manual.scoring" })
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(requireRoles(["admin", "director", "lecturer"], activeSessionService))
  .post(
    "/scoring/results/manualinput",
    (context) => CreateManualScoringResultController.handle(context),
    { detail: createManualScoringResultDocumentation },
  )
  .post(
    "/scoring/results/manualedit",
    (context) => EditManualScoringResultController.handle(context),
    { detail: editManualScoringResultDocumentation },
  )
  .post(
    "/scoring/results/delete",
    (context) => DeleteScoringResultController.handle(context),
    { detail: deleteScoringResultDocumentation },
  );

export const scoringRouter = new Elysia({ name: "scoring.router" })
  .use(scoringReadRouter)
  .use(scoringMethodWriteRouter)
  .use(scoringJobRouter)
  .use(manualScoringRouter);

import { Elysia } from "elysia";
import { openapi } from "@elysia/openapi";
import { accountsRouter } from "./modules/accounts/router";
import { sessionsRouter } from "./modules/sessions/router";
import { departmentsRouter } from "./modules/departments/router";
import { documentsRouter } from "./modules/documents/router";
import { logsRouter } from "./modules/logs/router";
import { submissionsRouter } from "./modules/submissions/router";
import { entriesRouter } from "./modules/entries/router";
import { scoringRouter } from "./modules/scoring/router";

export const router = new Elysia()
  .use(
    openapi({
      documentation: {
        components: {
          securitySchemes: {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
            },
          },
        },
      },
    }),
  )
  .use(accountsRouter)
  .use(sessionsRouter)
  .use(departmentsRouter)
  .use(documentsRouter)
  .use(logsRouter)
  .use(submissionsRouter)
  .use(entriesRouter)
  .use(scoringRouter);

import { Elysia } from "elysia";
import "dotenv/config";
import { cors } from "@elysiajs/cors";
import { openapi } from "@elysia/openapi";
import { errorResponse } from "./helper/response";
import { accountsRouter } from "./modules/accounts/router";
import { sessionsRouter } from "./modules/sessions/router";
import { departmentsRouter } from "./modules/departments/router";
import { documentsRouter } from "./modules/documents/router";
import { logsRouter } from "./modules/logs/router";
import { submissionsRouter } from "./modules/submissions/router";
import { entriesRouter } from "./modules/entries/router";
import { scoringRouter } from "./modules/scoring/router";

const configuredCorsOrigins = (process.env.ALLOWED_CORS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (configuredCorsOrigins.length === 0)
  throw new Error("ALLOWED_CORS must contain at least one allowed origin");

const allowedCorsOrigins = configuredCorsOrigins.map((origin) => {
  const hasHttpScheme = /^https?:\/\//i.test(origin);
  const scheme = hasHttpScheme ? "" : "https://";
  const candidate = new URL(`${scheme}${origin}`);
  const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(
    candidate.hostname,
  );
  const normalizedOrigin = hasHttpScheme
    ? candidate
    : new URL(`${isLoopback ? "http" : "https"}://${origin}`);

  if (
    !["http:", "https:"].includes(normalizedOrigin.protocol) ||
    normalizedOrigin.pathname !== "/" ||
    normalizedOrigin.search ||
    normalizedOrigin.hash ||
    normalizedOrigin.username ||
    normalizedOrigin.password
  )
    throw new Error(`ALLOWED_CORS contains an invalid origin: ${origin}`);

  return normalizedOrigin.origin;
});

const allowDirectAccess =
  process.env.ALLOW_DIRECT_ACCESS?.trim().toLowerCase() === "true";

export const router = new Elysia()
  .onRequest(({ request, set, status }) => {
    if (!allowDirectAccess && !request.headers.has("origin"))
      return status(
        403,
        errorResponse(
          { set },
          {
            status: 403,
            title: "Origin required",
            description:
              "Requests without an Origin header are not allowed by the server configuration.",
            errors: [
              {
                field: "origin",
                message: "A browser origin is required to access this API.",
              },
            ],
          },
        ),
      );
  })
  .use(
    cors({
      origin: allowedCorsOrigins,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 86400,
    }),
  )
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

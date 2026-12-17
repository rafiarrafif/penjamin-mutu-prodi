import type { OpenAPIV3 } from "openapi-types";
import {
  openApiErrorEnvelope,
  openApiJsonResponse,
  openApiSuccessEnvelope,
} from "../../../helper/openApiResponse";
export const communityServiceDataDocumentation: OpenAPIV3.OperationObject = {
  summary: "List community-service records",
  description: "Returns active PkM projects or student participation records.",
  tags: ["Miniworld - Community Service"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType"],
          properties: {
            operationType: { type: "string", enum: ["READ"] },
            program_study_id: { type: "string", format: "uuid" },
            period_id: { type: "string", format: "uuid" },
          },
        },
      },
    },
  },
  responses: {
    200: openApiJsonResponse(
      openApiSuccessEnvelope(200, "Active PkM records.", {
        type: "object",
        additionalProperties: true,
      }),
      "Community-service records retrieved.",
    ),
    400: openApiJsonResponse(openApiErrorEnvelope, "Invalid request."),
    401: openApiJsonResponse(openApiErrorEnvelope, "Authentication required."),
    403: openApiJsonResponse(openApiErrorEnvelope, "Insufficient permissions."),
  },
};

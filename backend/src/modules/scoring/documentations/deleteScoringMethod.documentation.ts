import type { OpenAPIV3 } from "openapi-types";
export const deleteScoringMethodDocumentation: OpenAPIV3.OperationObject = {
  summary: "Delete scoring method",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "scoring_method_id"],
          properties: {
            operationType: { type: "string", enum: ["DELETE"] },
            scoring_method_id: { type: "string" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Method deleted." },
    403: { description: "Forbidden lecturer." },
    404: { description: "Method not found." },
    409: { description: "Loading result exists." },
  },
};

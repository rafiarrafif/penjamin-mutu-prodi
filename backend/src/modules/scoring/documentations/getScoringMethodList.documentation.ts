import type { OpenAPIV3 } from "openapi-types";
export const getScoringMethodListDocumentation: OpenAPIV3.OperationObject = {
  summary: "List scoring methods",
  tags: ["Scoring"],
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
            data_requirements_objective: { type: "string" },
          },
        },
      },
    },
  },
  responses: { 200: { description: "Methods retrieved." } },
};

import type { OpenAPIV3 } from "openapi-types";
export const createScoringMethodDocumentation: OpenAPIV3.OperationObject = {
  summary: "Create scoring method",
  tags: ["Scoring"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: [
            "operationType",
            "data_requirements_objective",
            "name",
            "formula",
          ],
          properties: {
            operationType: { type: "string", enum: ["CREATE"] },
            data_requirements_objective: { type: "string" },
            name: { type: "string", maxLength: 255 },
            formula: { type: "string", maxLength: 2000 },
            success_rate: { type: "number", nullable: true },
            description: { type: "string", nullable: true, maxLength: 255 },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Method created." },
    400: { description: "Formula or validation error." },
    403: { description: "Forbidden lecturer." },
    404: { description: "Requirement not found." },
    409: { description: "Template missing." },
  },
};

import type { OpenAPIV3 } from "openapi-types";
export const getRequirementColumnListDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "List requirement template columns",
    tags: ["Documents"],
    security: [{ bearerAuth: [] }],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["operationType", "data_requirement_id"],
            properties: {
              operationType: { type: "string", enum: ["READ"] },
              data_requirement_id: { type: "string" },
            },
          },
        },
      },
    },
    responses: {
      200: { description: "Columns retrieved." },
      404: { description: "Requirement not found." },
    },
  };

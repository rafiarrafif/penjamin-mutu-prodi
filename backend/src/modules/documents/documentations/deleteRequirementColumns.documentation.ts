import type { OpenAPIV3 } from "openapi-types";
export const deleteRequirementColumnsDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "Delete requirement template columns",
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
              operationType: { type: "string", enum: ["DELETE"] },
              data_requirement_id: { type: "string" },
            },
          },
        },
      },
    },
    responses: {
      200: { description: "Columns deleted." },
      404: { description: "Requirement or template not found." },
      409: { description: "Template is referenced by scoring methods." },
    },
  };

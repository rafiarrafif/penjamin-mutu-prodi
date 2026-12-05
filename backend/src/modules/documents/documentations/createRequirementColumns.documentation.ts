import type { OpenAPIV3 } from "openapi-types";
export const createRequirementColumnsDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "Create requirement template columns",
    tags: ["Documents"],
    security: [{ bearerAuth: [] }],
    requestBody: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: ["operationType", "data_requirement_id", "file"],
            properties: {
              operationType: { type: "string", enum: ["CREATE"] },
              data_requirement_id: { type: "string" },
              file: { type: "string", format: "binary" },
            },
          },
        },
      },
    },
    responses: {
      200: { description: "Columns created." },
      400: { description: "Invalid CSV or file." },
      404: { description: "Requirement not found." },
      409: { description: "Template already exists." },
    },
  };

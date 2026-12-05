import type { OpenAPIV3 } from "openapi-types";

export const downloadRequirementColumnsDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "Download a requirement template",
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
              data_requirement_id: { type: "string", format: "uuid" },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description:
          "The template is returned as base64-encoded CSV containing the ordered column names as its only row.",
      },
      404: { description: "The active data requirement was not found." },
    },
  };

import type { OpenAPIV3 } from "openapi-types";
export const editRequirementColumnsDocumentation: OpenAPIV3.OperationObject = {
  summary: "Replace requirement template columns",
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
            operationType: { type: "string", enum: ["UPDATE"] },
            data_requirement_id: { type: "string" },
            file: { type: "string", format: "binary" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "Columns replaced." },
    400: { description: "Invalid CSV or file." },
    404: { description: "Requirement not found." },
    409: { description: "Cannot replace the template." },
  },
};

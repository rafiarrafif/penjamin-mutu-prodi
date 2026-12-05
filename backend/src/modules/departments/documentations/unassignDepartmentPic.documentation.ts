import type { OpenAPIV3 } from "openapi-types";

export const unassignDepartmentPicDocumentation: OpenAPIV3.OperationObject = {
  summary: "Unassign department PIC",
  tags: ["Departments"],
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["operationType", "department_id", "data_requirement_id"],
          properties: {
            operationType: { type: "string", enum: ["UPDATE"] },
            department_id: { type: "string", format: "uuid" },
            data_requirement_id: { type: "string", format: "uuid" },
            end_date: { type: "string", format: "date" },
          },
        },
      },
    },
  },
  responses: {
    200: { description: "PIC assignment history record ended." },
    400: { description: "The end date precedes the assignment start date." },
    401: { description: "Authentication is required." },
    403: { description: "Only an admin or director may unassign a PIC." },
    404: { description: "Active PIC assignment not found." },
  },
};

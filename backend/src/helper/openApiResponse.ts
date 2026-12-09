import type { OpenAPIV3 } from "openapi-types";

export const openApiResponseMessage: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["title", "description"],
  properties: {
    title: { type: "string" },
    description: { type: "string" },
  },
};

export const openApiErrorEnvelope: OpenAPIV3.SchemaObject = {
  type: "object",
  required: ["success", "status", "message", "errors"],
  properties: {
    success: { type: "boolean", enum: [false] },
    status: { type: "integer", minimum: 400, maximum: 599 },
    message: openApiResponseMessage,
    errors: {
      type: "array",
      description:
        "Validation issues use { field, message }; server, authorization, conflict, and not-found failures use { message } or { code }.",
      items: {
        type: "object",
        additionalProperties: true,
      },
    },
  },
};

export function openApiSuccessEnvelope(
  status: number,
  dataDescription: string,
  itemSchema: OpenAPIV3.SchemaObject = {
    type: "object",
    additionalProperties: true,
  },
): OpenAPIV3.SchemaObject {
  return {
    type: "object",
    required: ["success", "status", "message", "data"],
    properties: {
      success: { type: "boolean", enum: [true] },
      status: { type: "integer", enum: [status] },
      message: openApiResponseMessage,
      data: {
        type: "array",
        description: dataDescription,
        items: itemSchema,
      },
    },
  };
}

export function openApiJsonResponse(
  schema: OpenAPIV3.SchemaObject,
  description: string,
): OpenAPIV3.ResponseObject {
  return {
    description,
    content: {
      "application/json": { schema },
    },
  };
}

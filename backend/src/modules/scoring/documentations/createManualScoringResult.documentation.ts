import type { OpenAPIV3 } from "openapi-types";

export const createManualScoringResultDocumentation: OpenAPIV3.OperationObject =
  {
    summary: "Create manual scoring result",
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
              "data_submission_id",
              "scoring_method_id",
              "period_id",
              "result",
            ],
            properties: {
              operationType: { type: "string", enum: ["CREATE"] },
              data_submission_id: { type: "string", format: "uuid" },
              scoring_method_id: { type: "string", format: "uuid" },
              period_id: { type: "string", format: "uuid" },
              result: {
                type: "string",
                minLength: 1,
                maxLength: 255,
                description:
                  "The result of the scoring, must be a string between 1 and 255 characters.",
              },
            },
          },
        },
      },
    },
    responses: {
      201: { description: "Manual scoring result created." },
      400: { description: "The request body is invalid." },
      401: {
        description: "A valid signed JWT and active session are required.",
      },
      403: { description: "The account may not create this manual result." },
      404: { description: "Submission or scoring method not found." },
      409: { description: "The result conflicts with existing state." },
      500: { description: "An unexpected server error occurred." },
    },
  };

import type { Context } from "elysia";
import { handleError } from "../../../helper/errorHandler";
import { successResponse } from "../../../helper/response";
import {
  googleAuthorizationUrlSchema,
  requestGoogleAuthorizationSchema,
} from "../schemas/requestGoogleAuthorization.schema";
import type { RequestGoogleAuthorizationService } from "../services/requestGoogleAuthorization.service";

export class RequestGoogleAuthorizationController {
  constructor(private readonly service: RequestGoogleAuthorizationService) {}

  async handle({ body, set }: Context) {
    try {
      const input = requestGoogleAuthorizationSchema.parse(body ?? {});
      const result = googleAuthorizationUrlSchema.parse(
        await this.service.execute(input.callbackUri),
      );

      return successResponse(
        { set },
        {
          title: "Google login URL created",
          description: "Continue to Google to authenticate your account.",
          data: [{ authorizationUrl: result.authorizationUrl }],
        },
      );
    } catch (error) {
      return handleError(error, { set });
    }
  }
}

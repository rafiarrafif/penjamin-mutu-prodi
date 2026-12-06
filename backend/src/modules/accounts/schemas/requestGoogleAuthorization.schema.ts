import { z } from "zod";

export const requestGoogleAuthorizationSchema = z.object({
  callbackUri: z.url().optional(),
});

export const googleAuthorizationUrlSchema = z.object({
  state: z.string().min(1),
  authorizationUrl: z.url(),
});

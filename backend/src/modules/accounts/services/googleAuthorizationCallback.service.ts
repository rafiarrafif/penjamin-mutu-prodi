import { getGoogleProvider } from "../../../utils/googleOAuth";
import { getRedisClient, getRedisKey } from "../../../utils/redis";
import type { UpdateGoogleAccountForLoginRepositoryPort } from "../repositories/updateGoogleAccountForLogin.repository";
import type { CreateSessionService } from "../../sessions/services/createSession.service";
import { sendEmailSafely } from "../../../utils/email";

export class GoogleAuthorizationCallbackService {
  constructor(
    private readonly accountRepository: UpdateGoogleAccountForLoginRepositoryPort,
    private readonly sessionService: CreateSessionService,
  ) {}

  async exchangeCode(code: string, state: string): Promise<unknown> {
    const redis = await getRedisClient();
    const storedAuthorization = await redis.getDel(
      getRedisKey("oauth", "google", "pkce", state),
    );
    if (!storedAuthorization)
      throw Object.assign(
        new Error(
          "The Google authorization request expired or was already used.",
        ),
        { statusCode: 400 },
      );
    let codeVerifier = storedAuthorization;
    let callbackUri: string | undefined;
    try {
      const parsed: unknown = JSON.parse(storedAuthorization);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "codeVerifier" in parsed &&
        typeof parsed.codeVerifier === "string"
      ) {
        codeVerifier = parsed.codeVerifier;
        callbackUri =
          "callbackUri" in parsed && typeof parsed.callbackUri === "string"
            ? parsed.callbackUri
            : undefined;
      }
    } catch {
      // Older pending OAuth states contain only the verifier.
    }
    const google = await getGoogleProvider(callbackUri);
    const tokens = await google.validateAuthorizationCode(code, codeVerifier);
    const profileResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      { headers: { Authorization: `Bearer ${tokens.accessToken()}` } },
    );
    if (!profileResponse.ok)
      throw new Error("Google user profile could not be retrieved");
    return profileResponse.json();
  }

  async createLoginSession(
    email: string,
    sub: string,
    profilePicture: string | null,
    userAgent: string | null,
    ipAddress: string | null,
  ) {
    const account = await this.accountRepository.update(
      email,
      sub,
      profilePicture,
    );
    if (!account) return null;
    const session = (await this.sessionService.execute({
      accountId: (account as { id: string }).id,
      userAgent,
      ipAddress,
    })) as { id: string };
    const loginAccount = account as { email: string; fullname: string };
    await sendEmailSafely({
      to: loginAccount.email,
      subject: "New sign-in to your RSIProject account",
      text: `Hello ${loginAccount.fullname},\n\nA sign-in to your RSIProject account was completed at ${new Date().toISOString()}. If this was not you, please contact the system administrator.`,
    });
    return { sessionId: session.id, account };
  }
}

import type { Context } from "elysia";
import type { FindActiveSessionService } from "../../sessions/services/findActiveSession.service";

export function optionalSubmissionIdentity(
  activeSessionService: FindActiveSessionService,
) {
  return async ({
    request,
    jwt,
  }: Context & {
    jwt: {
      verify: (token?: string) => Promise<Record<string, unknown> | false>;
    };
  }) => {
    const authorization = request.headers.get("authorization");
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);
    if (!match) return { accountId: null, accountRole: null, sessionId: null };

    const claims = await jwt.verify(match[1]);
    if (
      !claims ||
      typeof claims.session_id !== "string" ||
      typeof claims.account !== "object" ||
      claims.account === null ||
      typeof (claims.account as Record<string, unknown>).id !== "string"
    )
      return { accountId: null, accountRole: null, sessionId: null };

    const session = await activeSessionService.execute(claims.session_id);
    if (
      !session ||
      session.account.deletedAt !== null ||
      session.account.id !== (claims.account as Record<string, unknown>).id
    )
      return { accountId: null, accountRole: null, sessionId: null };

    return {
      accountId: session.account.id,
      accountRole: session.account.role,
      sessionId: claims.session_id,
    };
  };
}

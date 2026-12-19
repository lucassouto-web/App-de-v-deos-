export const tiktokStages = {
  attempt: "Validação da solicitação",
  authorization: "Autorização",
  token: "Troca do token",
  scopes: "Escopos",
  profile: "Leitura do perfil",
  identifier: "Identificador da conta",
  save: "Salvamento",
} as const;

export type TikTokStage = keyof typeof tiktokStages;
export type TikTokDetail = {
  stage: (typeof tiktokStages)[TikTokStage];
  error?: string;
  logId?: string;
  checks?: { isName: boolean; empty: boolean; nonAlphanumeric: boolean };
};

// Only public OAuth and TikTok API error names, never a provider message
// or the authorization code from the callback.
const errors = new Set([
  "access_denied",
  "invalid_client",
  "invalid_grant",
  "invalid_request",
  "invalid_scope",
  "unauthorized_client",
  "unsupported_grant_type",
  "unsupported_response_type",
  "server_error",
  "temporarily_unavailable",
  "access_token_invalid",
  "internal_error",
  "invalid_params",
  "rate_limit_exceeded",
  "scope_not_authorized",
  "scope_permission_missed",
]);

export function tiktokError(value: unknown) {
  return typeof value === "string" && errors.has(value) ? value : undefined;
}

export function tiktokLogId(value: unknown) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(value)
    ? value
    : undefined;
}

export function readTikTokDiagnostic(
  params: URLSearchParams,
): TikTokDetail | undefined {
  const stage = params.get("stage");
  if (!stage || !Object.hasOwn(tiktokStages, stage)) return;
  const flags = params.get("checks");
  return {
    stage: tiktokStages[stage as TikTokStage],
    error: tiktokError(params.get("error")),
    logId: tiktokLogId(params.get("log_id")),
    checks:
      stage === "token" && flags && /^[01]{3}$/.test(flags)
        ? {
            isName: flags[0] === "1",
            empty: flags[1] === "1",
            nonAlphanumeric: flags[2] === "1",
          }
        : undefined,
  };
}

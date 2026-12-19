import {
  tiktokError,
  tiktokLogId,
  type TikTokStage,
} from "../src/tiktokDiagnostic.js";

function fields(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

// One per callback. Keep only the last request's safe metadata, never the
// response, request, exception or free-form error description.
export class TikTokDiagnostic {
  stage: TikTokStage = "attempt";
  private error?: string;
  private logId?: string;

  begin(stage: "token" | "profile" | "authorization") {
    this.stage = stage;
    this.error = undefined;
    this.logId = undefined;
  }

  capture(payload: unknown, accessToken?: string, refreshToken?: string) {
    const body = fields(payload);
    // OAuth errors are flat. User Info may return an error object even on 200.
    const nested = fields(body.error);
    const data = fields(body.data);
    const protectedValues = [
      accessToken,
      refreshToken,
      body.access_token,
      body.refresh_token,
      data.access_token,
      data.refresh_token,
      body.state,
      this.stage === "profile" ? undefined : body.code,
    ];
    const code = tiktokError(
      nested.code ??
        body.error ??
        (this.stage === "profile" ? body.code : undefined),
    );
    const logId = tiktokLogId(nested.log_id ?? body.log_id);
    this.error = safe(code, protectedValues);
    this.logId = safe(logId, protectedValues);
  }

  // A fragment is not sent to the host on the next request. The accounts
  // page removes it together with the OAuth result after reading it once.
  fragment(query: URLSearchParams) {
    const secret = process.env.TIKTOK_CLIENT_SECRET?.trim() ?? "";
    const protectedValues = [
      process.env.TIKTOK_CLIENT_KEY?.trim(),
      secret,
      ...query.getAll("state"),
      ...query.getAll("code"),
      ...query.getAll("access_token"),
      ...query.getAll("refresh_token"),
    ];
    const params = new URLSearchParams({ stage: this.stage });
    const error = safe(this.error, protectedValues);
    const logId = safe(this.logId, protectedValues);
    if (error) params.set("error", error);
    if (logId) params.set("log_id", logId);
    if (this.stage === "token") {
      const checks = [
        secret === "TIKTOK_CLIENT_SECRET",
        secret.length === 0,
        /[^a-zA-Z0-9]/.test(secret),
      ];
      params.set("checks", checks.map(Number).join(""));
    }
    return `?${params}`;
  }
}

function safe(value: string | undefined, protectedValues: unknown[]) {
  if (
    value &&
    !protectedValues.some(
      (v) => typeof v === "string" && v.length > 0 && value.includes(v),
    )
  )
    return value;
}

import { apiRequest } from "./api-client";

/** Sends a new verification email (a link and a code, valid for 24 hours). */
export function resendVerificationEmail(email: string) {
  return apiRequest<{ message: string }>("auth/resend-verification", {
    method: "POST",
    body: { email: email.trim().toLowerCase(), app: "vehicle" },
    timeoutMs: 30_000,
  });
}

/** Confirms the email with the code from the email. */
export function verifyEmailCode(code: string) {
  return apiRequest<{ message: string }>("auth/verify-email", {
    method: "POST",
    body: { token: code.trim() },
  });
}

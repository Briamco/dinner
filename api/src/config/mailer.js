import { Resend } from "resend";
import { mailConfig } from "./env.js";

export function createResendClient(apiKey = mailConfig.apiKey) {
  if (!apiKey) return null;
  return new Resend(apiKey);
}

export const resend =
  mailConfig.mode === "mock" ? null : createResendClient();
export default resend;

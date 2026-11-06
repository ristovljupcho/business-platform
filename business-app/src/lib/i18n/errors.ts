import type { ZodIssue } from "zod";
import { macedonian, translate, type Language } from "./messages";

export function localizedError(error: Error, language: Language): string {
  if (language === "en") return error.message;
  if (Object.hasOwn(macedonian, error.message))
    return translate(language, error.message);
  const status = "status" in error ? Number(error.status) : 0;
  const message =
    status === 404
      ? "The requested record was not found."
      : status === 400
        ? "Check the information and try again."
        : status === 401
          ? "You need to sign in to continue."
          : status === 403
            ? "You do not have permission for this action."
            : status === 409
              ? "This request conflicts with the latest data. Refresh and review availability or order status."
              : "Unable to connect. Please try again.";
  return translate(language, message);
}

export function validationMessage(issue: ZodIssue, language: Language): string {
  if (issue.message === "Must not be blank" || issue.code === "invalid_type")
    return translate(language, "This field is required.");
  if (issue.path[0] === "country")
    return translate(language, "Use a two-letter country code, such as MK.");
  if (issue.message === "Invalid email")
    return translate(language, "Invalid email");
  if (issue.code === "too_big")
    return translate(language, "Enter no more than {maximum} characters.", {
      maximum: Number(issue.maximum),
    });
  if (Object.hasOwn(macedonian, issue.message))
    return translate(language, issue.message);
  return translate(language, "Check this field.");
}

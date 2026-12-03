/**
 * ============================================================================
 * 10AI SCHOOL — STUDENT FEEDBACK SYSTEM CONFIGURATION
 * ============================================================================
 *
 * Supply your deployed Google Apps Script Web App URL below (or via the
 * `VITE_APPS_SCRIPT_URL` environment variable).
 *
 * Example:
 * "https://script.google.com/macros/s/AKfycbx.../exec"
 */

export const APPS_SCRIPT_CONFIG = {
  /**
   * Google Apps Script Web App endpoint URL.
   * Replace the placeholder string below with your live `/exec` Web App URL,
   * or set VITE_APPS_SCRIPT_URL in your environment variables.
   */
  WEB_APP_URL:
    (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined)?.trim() ||
    "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL",

  /**
   * Maximum time (in milliseconds) to wait for Apps Script confirmation
   * before treating the submission as timed out.
   */
  SUBMISSION_TIMEOUT_MS: 25000,

  /**
   * Grace window (in milliseconds) after the hidden iframe finishes loading
   * for nested Apps Script HtmlService frames to emit their postMessage.
   */
  POST_LOAD_GRACE_MS: 7000,

  /**
   * Expected source identifier emitted by the Apps Script HtmlService response.
   */
  RESPONSE_SOURCE_ID: "10ai-feedback-apps-script",
} as const;

export const BRAND_CONFIG = {
  SCHOOL_NAME: "10AI School",
  LOGO_URL: "https://i.ibb.co/PsXt9HHX/10-AI-Logo.png",
  FORM_TITLE: "Student Feedback Form",
  FORM_SUBTITLE:
    "Your feedback helps us improve the learning experience at 10AI School. Please take a moment to share your honest feedback about today's class.",
  SUCCESS_MESSAGE:
    "Thank you for your feedback! Your response has been submitted successfully. We appreciate your contribution to improving the learning experience at 10AI School.",
} as const;

export const URL_ROUTING_CONFIG = {
  /**
   * Accepted query parameter keys for the facilitator's unique routing token.
   * Checked in order of priority.
   */
  TOKEN_PARAM_KEYS: [
    "token",
    "t",
    "routingToken",
    "facilitatorToken",
    "fid",
    "code",
    "key",
  ] as const,

  /**
   * Optional URL metadata keys preserved across submission without ever
   * exposing editable selection fields to students.
   */
  PROGRAM_PARAM_KEYS: ["program", "prog", "track"] as const,
  COHORT_PARAM_KEYS: ["cohort", "batch"] as const,
  SESSION_PARAM_KEYS: ["session", "class", "module"] as const,
} as const;

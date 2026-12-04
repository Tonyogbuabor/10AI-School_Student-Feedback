import {APPS_SCRIPT_CONFIG} from "../config/feedbackConfig";
import type {
  AppsScriptResponseMessage,
  FeedbackSubmissionPayload,
} from "../types/feedback";

export interface SubmissionResult {
  ok: true;
  message: string;
}

export class SubmissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SubmissionError";
  }
}

export function isAppsScriptConfigured(): boolean {
  const url = APPS_SCRIPT_CONFIG.WEB_APP_URL.trim();
  if (!url) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isAllowedResponseOrigin(origin: string, endpointUrl: string): boolean {
  if (!origin) {
    return false;
  }
  // Sandboxed inner frames inside Google Apps Script can report serialized "null" origin;
  // caller also verifies event.source belongs to the submission iframe tree.
  if (origin === "null") {
    return true;
  }
  try {
    const originHost = new URL(origin).hostname.toLowerCase();
    const endpointHost = new URL(endpointUrl).hostname.toLowerCase();

    if (originHost === endpointHost) {
      return true;
    }
    if (
      originHost === "script.google.com" ||
      originHost.endsWith(".googleusercontent.com")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isDescendantWindow(
  target: MessageEventSource,
  parentWin: Window,
  maxDepth: number
): boolean {
  if (maxDepth <= 0) {
    return false;
  }
  try {
    const count = parentWin.length;
    for (let i = 0; i < count; i += 1) {
      const child = parentWin[i];
      if (!child) continue;
      if (child === target) {
        return true;
      }
      if (isDescendantWindow(target, child, maxDepth - 1)) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Verifies that the postMessage event originated from the submission iframe
 * (`event.source === iframe.contentWindow`) or one of Google Apps Script's
 * nested sandbox child frames inside that submission iframe.
 */
function isEventFromSubmissionIframe(
  source: MessageEventSource | null,
  iframeWindow: Window | null
): boolean {
  if (!source || !iframeWindow) {
    return false;
  }
  if (source === iframeWindow) {
    return true;
  }
  try {
    let current = source as Window;
    for (let depth = 0; depth < 6; depth += 1) {
      if (current === iframeWindow) {
        return true;
      }
      if (!current.parent || current.parent === current) {
        break;
      }
      current = current.parent;
    }
  } catch {
    // Fallback to downward traversal below
  }
  return isDescendantWindow(source, iframeWindow, 4);
}

export function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Submits the feedback payload as a JSON string inside an HTML form field
 * named `payload`, targeting a hidden iframe. Resolves ONLY when the Apps
 * Script backend sends a postMessage from the submission iframe with `ok: true`.
 */
export function submitFeedbackViaHiddenIframe(
  payload: FeedbackSubmissionPayload
): Promise<SubmissionResult> {
  if (!isAppsScriptConfigured()) {
    return Promise.reject(
      new SubmissionError(
        "The feedback endpoint URL is invalid or missing. Please verify APPS_SCRIPT_CONFIG.WEB_APP_URL in src/config/feedbackConfig.ts."
      )
    );
  }

  const token = payload.token.trim();
  if (!token) {
    return Promise.reject(
      new SubmissionError(
        "This page is missing a facilitator session link token. Please open the exact feedback URL shared for your class."
      )
    );
  }

  const endpointUrl = APPS_SCRIPT_CONFIG.WEB_APP_URL.trim();

  return new Promise<SubmissionResult>((resolve, reject) => {
    const frameName = `tenai_gas_frame_${payload.requestId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    let settled = false;
    let formSubmitted = false;
    let overallTimer: number | undefined;
    let postLoadTimer: number | undefined;

    const iframe = document.createElement("iframe");
    iframe.name = frameName;
    iframe.id = frameName;
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";

    const form = document.createElement("form");
    form.method = "POST";
    form.action = endpointUrl;
    form.target = frameName;
    form.enctype = "application/x-www-form-urlencoded";
    form.style.display = "none";

    const payloadInput = document.createElement("input");
    payloadInput.type = "hidden";
    payloadInput.name = "payload";
    payloadInput.value = JSON.stringify(payload);
    form.appendChild(payloadInput);

    const cleanup = () => {
      window.removeEventListener("message", handleWindowMessage);
      if (overallTimer !== undefined) {
        window.clearTimeout(overallTimer);
      }
      if (postLoadTimer !== undefined) {
        window.clearTimeout(postLoadTimer);
      }
      window.setTimeout(() => {
        if (form.parentNode) {
          form.parentNode.removeChild(form);
        }
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 250);
    };

    const settleSuccess = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({ok: true, message});
    };

    const settleError = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new SubmissionError(message));
    };

    const handleWindowMessage = (event: MessageEvent) => {
      if (!isEventFromSubmissionIframe(event.source, iframe.contentWindow)) {
        return;
      }

      if (!isAllowedResponseOrigin(event.origin, endpointUrl)) {
        return;
      }

      let data: AppsScriptResponseMessage | null = null;
      if (typeof event.data === "string") {
        try {
          data = JSON.parse(event.data) as AppsScriptResponseMessage;
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === "object") {
        data = event.data as AppsScriptResponseMessage;
      }

      if (!data) {
        return;
      }

      if (data.requestId && data.requestId !== payload.requestId) {
        return;
      }

      if (typeof data.ok !== "boolean") {
        return;
      }

      if (data.ok === true) {
        settleSuccess(
          data.message || "Feedback recorded successfully by backend."
        );
      } else {
        settleError(
          data.message ||
            data.error ||
            "The server could not save your feedback. Please try again."
        );
      }
    };

    window.addEventListener("message", handleWindowMessage);

    overallTimer = window.setTimeout(() => {
      settleError(
        "Your submission timed out before receiving confirmation from the server. Please try submitting again."
      );
    }, APPS_SCRIPT_CONFIG.SUBMISSION_TIMEOUT_MS);

    document.body.appendChild(iframe);
    document.body.appendChild(form);

    // Attach load/error handlers after appendChild so initial about:blank
    // insertion does not trigger the post-submission grace timer prematurely.
    iframe.addEventListener("load", () => {
      if (settled || !formSubmitted) return;
      if (postLoadTimer !== undefined) {
        window.clearTimeout(postLoadTimer);
      }
      postLoadTimer = window.setTimeout(() => {
        settleError(
          "We could not confirm your submission from the server. Please verify the Apps Script deployment and try again."
        );
      }, APPS_SCRIPT_CONFIG.POST_LOAD_GRACE_MS);
    });

    iframe.addEventListener("error", () => {
      if (!formSubmitted) return;
      settleError(
        "Unable to reach the feedback server. Please check your internet connection and try again."
      );
    });

    try {
      formSubmitted = true;
      form.submit();
    } catch {
      settleError(
        "Your browser blocked the form submission request. Please try again."
      );
    }
  });
}

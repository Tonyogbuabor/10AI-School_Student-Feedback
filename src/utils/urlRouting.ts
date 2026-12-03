import {URL_ROUTING_CONFIG} from "../config/feedbackConfig";
import type {RoutingMetadata} from "../types/feedback";

function pickFirstParam(
  params: URLSearchParams,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const value = params.get(key);
    if (value && value.trim().length > 0) {
      return value.trim();
    }
  }
  return null;
}

/**
 * Extracts and freezes the facilitator routing token and any accompanying
 * cohort/program URL parameters on load so they remain immutable throughout
 * the student's session and submission lifecycle.
 */
export function extractRoutingMetadataFromUrl(
  search: string = typeof window !== "undefined" ? window.location.search : "",
  hash: string = typeof window !== "undefined" ? window.location.hash : ""
): RoutingMetadata {
  const params = new URLSearchParams(search);

  // Also inspect hash query params (e.g. `/#/?token=...`) if search is empty
  if (!pickFirstParam(params, URL_ROUTING_CONFIG.TOKEN_PARAM_KEYS) && hash.includes("?")) {
    const hashQuery = hash.slice(hash.indexOf("?"));
    const hashParams = new URLSearchParams(hashQuery);
    hashParams.forEach((val, key) => {
      if (!params.has(key)) {
        params.set(key, val);
      }
    });
  }

  const routingToken =
    pickFirstParam(params, URL_ROUTING_CONFIG.TOKEN_PARAM_KEYS) ?? "";
  const program = pickFirstParam(params, URL_ROUTING_CONFIG.PROGRAM_PARAM_KEYS);
  const cohort = pickFirstParam(params, URL_ROUTING_CONFIG.COHORT_PARAM_KEYS);
  const session = pickFirstParam(params, URL_ROUTING_CONFIG.SESSION_PARAM_KEYS);

  const referrerQueryParams: Record<string, string> = {};
  params.forEach((val, key) => {
    const trimmed = val.trim();
    if (trimmed.length > 0) {
      referrerQueryParams[key] = trimmed;
    }
  });

  return Object.freeze({
    routingToken,
    program,
    cohort,
    session,
    referrerQueryParams: Object.freeze(referrerQueryParams),
  });
}

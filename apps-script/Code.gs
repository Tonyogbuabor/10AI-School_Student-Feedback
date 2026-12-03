/**
 * ============================================================================
 * 10AI SCHOOL — STUDENT FEEDBACK GOOGLE APPS SCRIPT BACKEND (Code.gs)
 * ============================================================================
 *
 * Responsibilities:
 * 1. Parse the JSON string from `e.parameter.payload` submitted via HTML form POST.
 * 2. Validate the unique facilitator routing token server-side.
 * 3. Resolve facilitator, program, cohort, and destination worksheet tab.
 * 4. Validate all required feedback fields and append a row safely using LockService.
 * 5. Return an HtmlService response (XFrameOptionsMode.ALLOWALL) that sends
 *    a postMessage confirmation back to the parent web app.
 */

var RESPONSE_SOURCE_ID = "10ai-feedback-apps-script";

/**
 * Map unique opaque facilitator routing tokens to their destination worksheet
 * and class metadata. Replace the sample token strings with your own private
 * random tokens before sharing links with students.
 *
 * You may also add multiple tokens per facilitator (for example, one per cohort
 * or program) pointing to the appropriate worksheet tab.
 */
var FACILITATOR_ROUTES = {
  "a7d91f83b2c64e01a5f9d782c3e6b410": {
    facilitator: "Anthony",
    program: "AI Engineering",
    cohort: "Current Cohort",
    worksheetName: "Anthony"
  },
  "b8e21a94c3d75f02b6a0e893d4f7c521": {
    facilitator: "Pius",
    program: "AI Engineering",
    cohort: "Current Cohort",
    worksheetName: "Pius"
  },
  "c9f32b05d4e86a13c7b1f904e5a8d632": {
    facilitator: "Caleb",
    program: "AI Engineering",
    cohort: "Current Cohort",
    worksheetName: "Caleb"
  },
  "d0a43c16e5f97b24d8c2a015f6b9e743": {
    facilitator: "Alim",
    program: "AI Engineering",
    cohort: "Current Cohort",
    worksheetName: "Alim"
  },
  "e1b54d27f6a08c35e9d3b12607cafe4": {
    facilitator: "Mercy",
    program: "AI Engineering",
    cohort: "Current Cohort",
    worksheetName: "Mercy"
  },
  "f2c65e38a7b19d46f0e4c23718dbaf5": {
    facilitator: "Gbotemi",
    program: "AI Engineering",
    cohort: "Current Cohort",
    worksheetName: "Gbotemi"
  }
};

var SHEET_HEADERS = [
  "Submission Timestamp",
  "Request ID",
  "Facilitator",
  "Program",
  "Cohort",
  "Session",
  "Routing Token",
  "1. Class Experience",
  "2. Facilitator Delivery (1-10)",
  "3. Facilitator Engagement (1-10)",
  "4. Learning Confidence",
  "5. Application of Learning",
  "6. Honest Feedback",
  "7. Suggested Improvements",
  "8. Student Email"
];

function doPost(e) {
  var requestId = "";

  try {
    if (!e || !e.parameter || !e.parameter.payload) {
      return buildIframeResponse(
        requestId,
        "error",
        "Missing feedback payload in submission request."
      );
    }

    var payload = JSON.parse(e.parameter.payload);
    requestId = payload && payload.requestId ? String(payload.requestId) : "";

    var rawToken = payload && (payload.routingToken || payload.token);
    var token = rawToken ? String(rawToken).trim() : "";
    if (!token || !Object.prototype.hasOwnProperty.call(FACILITATOR_ROUTES, token)) {
      return buildIframeResponse(
        requestId,
        "error",
        "Invalid or unrecognized facilitator routing token. Please use the exact link shared for your class."
      );
    }

    var validationError = validatePayload(payload);
    if (validationError) {
      return buildIframeResponse(requestId, "error", validationError);
    }

    var route = FACILITATOR_ROUTES[token];
    var metadata = payload.metadata || {};
    var program =
      metadata.program && String(metadata.program).trim()
        ? String(metadata.program).trim()
        : route.program;
    var cohort =
      metadata.cohort && String(metadata.cohort).trim()
        ? String(metadata.cohort).trim()
        : route.cohort;
    var session =
      metadata.session && String(metadata.session).trim()
        ? String(metadata.session).trim()
        : "";

    var lock = LockService.getScriptLock();
    lock.waitLock(15000);

    try {
      var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = spreadsheet.getSheetByName(route.worksheetName);

      if (!sheet) {
        sheet = spreadsheet.insertSheet(route.worksheetName);
      }

      if (sheet.getLastRow() === 0) {
        sheet.appendRow(SHEET_HEADERS);
        sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setFontWeight("bold");
        sheet.setFrozenRows(1);
      }

      sheet.appendRow([
        payload.submittedAt || new Date().toISOString(),
        requestId,
        route.facilitator,
        program,
        cohort,
        session,
        token,
        payload.classExperience,
        Number(payload.facilitatorDeliveryRating),
        Number(payload.facilitatorEngagementRating),
        payload.learningConfidence,
        payload.learningApplication,
        payload.honestFeedback,
        payload.suggestedImprovements,
        payload.studentEmail
      ]);
    } finally {
      lock.releaseLock();
    }

    return buildIframeResponse(
      requestId,
      "success",
      "Your feedback has been recorded successfully."
    );
  } catch (err) {
    return buildIframeResponse(
      requestId,
      "error",
      "Server error while recording feedback: " + (err && err.message ? err.message : String(err))
    );
  }
}

function validatePayload(payload) {
  var allowedExperience = ["Excellent", "Very Good", "Good", "Fair", "Poor"];
  var allowedTriState = ["Yes", "No", "Maybe"];

  if (allowedExperience.indexOf(payload.classExperience) === -1) {
    return "Invalid class experience rating.";
  }

  var delivery = Number(payload.facilitatorDeliveryRating);
  if (!isFinite(delivery) || delivery < 1 || delivery > 10) {
    return "Facilitator delivery rating must be between 1 and 10.";
  }

  var engagement = Number(payload.facilitatorEngagementRating);
  if (!isFinite(engagement) || engagement < 1 || engagement > 10) {
    return "Facilitator engagement rating must be between 1 and 10.";
  }

  if (allowedTriState.indexOf(payload.learningConfidence) === -1) {
    return "Invalid learning confidence response.";
  }

  if (allowedTriState.indexOf(payload.learningApplication) === -1) {
    return "Invalid learning application response.";
  }

  if (!payload.honestFeedback || !String(payload.honestFeedback).trim()) {
    return "Honest feedback is required.";
  }

  if (!payload.suggestedImprovements || !String(payload.suggestedImprovements).trim()) {
    return "Suggested improvements are required.";
  }

  var email = payload.studentEmail ? String(payload.studentEmail).trim() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "A valid student email address is required.";
  }

  return null;
}

function buildIframeResponse(requestId, status, message) {
  var result = {
    source: RESPONSE_SOURCE_ID,
    requestId: requestId || "",
    status: status,
    message: message
  };

  var serialized = JSON.stringify(result).replace(/</g, "\\u003c");

  var html = [
    "<!DOCTYPE html>",
    "<html>",
    "<head><meta charset='utf-8'></head>",
    "<body>",
    "<script>",
    "(function () {",
    "  var data = " + serialized + ";",
    "  try {",
    "    var target = window.parent;",
    "    while (target) {",
    "      target.postMessage(data, '*');",
    "      if (target === window.top) break;",
    "      target = target.parent;",
    "    }",
    "  } catch (e) {}",
    "})();",
    "</script>",
    "</body>",
    "</html>"
  ].join("\n");

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

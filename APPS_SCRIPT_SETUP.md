# 10AI School — Google Apps Script Backend Setup Guide

This guide explains how to connect the Student Feedback System frontend to Google Sheets using Google Apps Script.

---

## 1. Create the Google Sheet & Apps Script Project

1. Open [Google Sheets](https://sheets.google.com) and create a new spreadsheet (e.g., **10AI School Student Feedback**).
2. In the spreadsheet menu, open **Extensions → Apps Script**.
3. Replace the default contents of `Code.gs` with the contents of `apps-script/Code.gs` from this repository.
4. Save the project (**Ctrl+S** / **Cmd+S**).

---

## 2. Configure Facilitator Routing Tokens

Inside `apps-script/Code.gs`, edit the `FACILITATOR_ROUTES` object:

- Each entry maps a unique secret token (used in the shared URL) to:
  - `facilitator`: Facilitator name (`Anthony`, `Pius`, `Caleb`, `Alim`, `Mercy`, or `Gbotemi`)
  - `program`: Default program name
  - `cohort`: Default cohort name
  - `worksheetName`: Destination tab name inside your Google Sheet
- **Security Tip**: Replace the sample tokens (`tok_anthony_01`, etc.) with unpredictable random tokens (e.g., `ant_9f4k2m8x`) before sharing links with students.
- The script automatically creates each worksheet tab and bold header row on the first submission for that facilitator.

---

## 3. Deploy as a Google Apps Script Web App

1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Configure the deployment settings:
   - **Description**: `10AI School Student Feedback Backend`
   - **Execute as**: `Me (your Google account)`
   - **Who has access**: `Anyone`
4. Click **Deploy**, review permissions, and authorize the script.
5. Copy the generated **Web app URL** (it ends in `/exec`, e.g. `https://script.google.com/macros/s/AKfycb.../exec`).

> **Important**: Whenever you modify `Code.gs` later, create a **New version** under **Deploy → Manage deployments → Edit** so the live `/exec` URL reflects your changes.

---

## 4. Connect the Frontend Configuration

Open `src/config/feedbackConfig.ts` and paste your Web App URL into `APPS_SCRIPT_CONFIG.WEB_APP_URL`:

```ts
WEB_APP_URL:
  (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined)?.trim() ||
  "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec",
```

Alternatively, set `VITE_APPS_SCRIPT_URL` in your hosting environment variables without modifying the source file.

---

## 5. Share Facilitator-Specific Links

Share the deployed web app URL with the matching `?token=` query parameter for each facilitator. You may also optionally pass `program`, `cohort`, or `session` query parameters if you want per-class overrides stored alongside the token:

- Anthony: `https://your-app-domain/?token=tok_anthony_01`
- Pius: `https://your-app-domain/?token=tok_pius_02`
- Caleb: `https://your-app-domain/?token=tok_caleb_03`
- Alim: `https://your-app-domain/?token=tok_alim_04`
- Mercy: `https://your-app-domain/?token=tok_mercy_05`
- Gbotemi: `https://your-app-domain/?token=tok_gbotemi_06`

Optional cohort/program example:
`https://your-app-domain/?token=tok_anthony_01&program=AI+Engineering&cohort=December+2026`

Students never see or edit the facilitator, program, or cohort fields—the form preserves these parameters automatically and submits the JSON payload inside a hidden `<iframe>` HTML form POST (`name="payload"`), awaiting explicit `postMessage` confirmation from Apps Script before clearing the form.

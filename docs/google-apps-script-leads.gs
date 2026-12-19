/**
 * Google Apps Script — Portfolio Lead & Resume Collector
 *
 * Setup:
 * 1. Create a Google Sheet (e.g. "Portfolio Leads").
 * 2. Open Extensions -> Apps Script, delete any default code, and paste this script.
 * 3. Click Deploy -> New deployment -> Select type: "Web app".
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 4. Copy the Web App URL (ends with /exec) and paste it into
 *    LEAD_WEBHOOK_URL inside src/app/data/portfolio.data.ts.
 */

const SHEET_HEADERS = ['Timestamp', 'Type', 'Email', 'Name', 'Company', 'Message'];

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    const data = JSON.parse(raw);

    const email = String(data.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return jsonOut({ ok: false, error: 'Invalid email address.' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheets()[0];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(SHEET_HEADERS);
    }

    const type = String(data.type || 'resume_download').trim();
    const name = String(data.name || '').trim();
    const company = String(data.company || '').trim();
    const message = String(data.message || '').trim();
    const timestamp = String(data.timestamp || new Date().toISOString());

    sheet.appendRow([timestamp, type, email, name, company, message]);

    // Notify your private Google account email without exposing it on the website
    const ownerEmail = Session.getEffectiveUser().getEmail();
    if (ownerEmail) {
      const subject =
        type === 'resume_download'
          ? 'Portfolio Resume Download: ' + email
          : 'Portfolio Inquiry from ' + (name || email);
      const body = [
        'Type: ' + type,
        'Email: ' + email,
        name ? 'Name: ' + name : '',
        company ? 'Company: ' + company : '',
        message ? '\nMessage:\n' + message : '',
        '\nTimestamp: ' + timestamp,
      ]
        .filter(Boolean)
        .join('\n');

      MailApp.sendEmail(ownerEmail, subject, body);
    }

    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function jsonOut(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

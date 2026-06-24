import { NextResponse } from "next/server";
import { Resend } from "resend";

type RequestAccessPayload = {
  fullName: string;
  businessName: string;
  phone: string;
  email: string;
  website: string;
  socialLink: string;
  notes: string;
  acceptTerms: boolean;
  acceptSms: boolean;
};

const toSafeString = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const toBoolean = (value: unknown) => value === true;

const buildPayload = (body: Record<string, unknown>): RequestAccessPayload => ({
  fullName: toSafeString(body.fullName || body.name),
  businessName: toSafeString(body.businessName),
  phone: toSafeString(body.phone),
  email: toSafeString(body.email).toLowerCase(),
  website: toSafeString(body.website),
  socialLink: toSafeString(body.socialLink),
  notes: toSafeString(body.notes),
  acceptTerms: toBoolean(body.acceptTerms),
  acceptSms: toBoolean(body.acceptSms),
});

const validatePayload = (payload: RequestAccessPayload) => {
  if (!payload.fullName) return "Full Name is required.";
  if (!payload.businessName) return "Business Name is required.";
  if (!payload.phone) return "Phone Number is required.";
  if (!payload.email) return "Email is required.";
  if (!payload.acceptTerms) {
    return "You must agree to the Terms of Service and Privacy Policy.";
  }
  return null;
};

const forwardToGoogleSheets = async (
  payload: RequestAccessPayload,
  submittedAt: string,
) => {
  // const webhookUrl = process.env.REQUEST_ACCESS_SHEET_WEBHOOK_URL;
  // Deployement ID : AKfycbxHtgUgB3A_JgYYe5v2fPWOBxanmLQOto0c7KCTCAsEGQuvILMn86ItjICDSePan5ol
  const webhookUrl =
    "https://script.google.com/macros/s/AKfycbxHtgUgB3A_JgYYe5v2fPWOBxanmLQOto0c7KCTCAsEGQuvILMn86ItjICDSePan5ol/exec";
  if (!webhookUrl) return;

  // const webhookSecret = process.env.REQUEST_ACCESS_SHEET_WEBHOOK_SECRET;
  const webhookSecret = "tV_mNO4-Zja7zK3WEmO0YuLNpfsYkYnsCBYKuumy3SU";
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(webhookSecret ? { "X-Webhook-Secret": webhookSecret } : {}),
    },
    body: JSON.stringify({
      ...payload,
      submittedAt,
      ...(webhookSecret ? { secret: webhookSecret } : {}),
    }),
  });

  const responseText = await response.text();
  let responseJson: { ok?: boolean; error?: string } | null = null;
  console.log("[Google Sheets Webhook] Response Text:", responseText);
  console.log("[Google Sheets Webhook] Response:", response);

  if (responseText) {
    try {
      responseJson = JSON.parse(responseText) as {
        ok?: boolean;
        error?: string;
      };
    } catch {
      responseJson = null;
    }
  }

  if (!response.ok) {
    throw new Error(
      `Google Sheets webhook failed with status ${response.status}.`,
    );
  }

  if (responseJson?.ok === false) {
    throw new Error(
      `Google Sheets webhook rejected the request: ${responseJson.error || "Unknown error"}.`,
    );
  }
};

const sendNotificationEmail = async (
  payload: RequestAccessPayload,
  submittedAt: string,
) => {
  // const resendApiKey = process.env.RESEND_API_KEY;
  const resendApiKey = "re_6n8977EA_3P8tV5k8g8XqQF7u7VSiETv3";
  // const notifyEmail = process.env.REQUEST_ACCESS_NOTIFY_EMAIL;
  const notifyEmail = "bahaa@lucienfaber.ai";
  // const fromEmail = process.env.REQUEST_ACCESS_FROM_EMAIL;
  const fromEmail = "onboarding@resend.dev";

  if (!resendApiKey || !notifyEmail || !fromEmail) return;

  const resend = new Resend("re_6n8977EA_3P8tV5k8g8XqQF7u7VSiETv3");

  await resend.emails.send({
    from: fromEmail,
    to: "bahaa@lucienfaber.ai",
    subject: `New request access lead: ${payload.businessName}`,
    html: `
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fb;padding:40px 0;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e6e8ec;">
              
              <!-- Header -->
              <tr>
                <td style="background:#0f172a;color:#ffffff;padding:20px 30px;font-size:20px;font-weight:600;">
                  New Request Access Lead
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding:30px;">
                  
                  <p style="margin:0 0 20px;color:#374151;font-size:14px;">
                    A new business has requested access. Here are the submitted details:
                  </p>

                  <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
                    
                    <tr>
                      <td style="color:#6b7280;width:140px;"><strong>Business</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.businessName)}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Name</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.fullName)}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>Phone</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.phone)}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Email</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.email)}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>Website</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.website || "-")}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Instagram / Social</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.socialLink || "-")}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>Notes</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.notes || "-")}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Terms Accepted</strong></td>
                      <td style="color:#111827;">${payload.acceptTerms ? "Yes" : "No"}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>SMS Consent</strong></td>
                      <td style="color:#111827;">${payload.acceptSms ? "Yes" : "No"}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Submitted</strong></td>
                      <td style="color:#111827;">${escapeHtml(submittedAt)}</td>
                    </tr>

                  </table>

                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="padding:20px 30px;background:#f9fafb;color:#6b7280;font-size:12px;">
                  This notification was automatically generated by the Lucien AI.
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
      `,
  });

  await resend.emails.send({
    from: fromEmail,
    to: "lucien@lucienfaber.ai",
    subject: `New request access lead: ${payload.businessName}`,
    html: `
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f7fb;padding:40px 0;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e6e8ec;">
              
              <!-- Header -->
              <tr>
                <td style="background:#0f172a;color:#ffffff;padding:20px 30px;font-size:20px;font-weight:600;">
                  New Request Access Lead
                </td>
              </tr>

              <!-- Content -->
              <tr>
                <td style="padding:30px;">
                  
                  <p style="margin:0 0 20px;color:#374151;font-size:14px;">
                    A new business has requested access. Here are the submitted details:
                  </p>

                  <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
                    
                    <tr>
                      <td style="color:#6b7280;width:140px;"><strong>Business</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.businessName)}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Name</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.fullName)}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>Phone</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.phone)}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Email</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.email)}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>Website</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.website || "-")}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Instagram / Social</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.socialLink || "-")}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>Notes</strong></td>
                      <td style="color:#111827;">${escapeHtml(payload.notes || "-")}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Terms Accepted</strong></td>
                      <td style="color:#111827;">${payload.acceptTerms ? "Yes" : "No"}</td>
                    </tr>

                    <tr>
                      <td style="color:#6b7280;"><strong>SMS Consent</strong></td>
                      <td style="color:#111827;">${payload.acceptSms ? "Yes" : "No"}</td>
                    </tr>

                    <tr style="background:#f9fafb;">
                      <td style="color:#6b7280;"><strong>Submitted</strong></td>
                      <td style="color:#111827;">${escapeHtml(submittedAt)}</td>
                    </tr>

                  </table>

                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="padding:20px 30px;background:#f9fafb;color:#6b7280;font-size:12px;">
                  This notification was automatically generated by the Lucien AI.
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
      `,
  });
};

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const payload = buildPayload(rawBody as Record<string, unknown>);
  const validationError = validatePayload(payload);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const submittedAt = new Date().toLocaleString();

  try {
    await Promise.all([
      forwardToGoogleSheets(payload, submittedAt),
      sendNotificationEmail(payload, submittedAt),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Request Access] Submission forwarding failed:", error);
    return NextResponse.json(
      { error: "Submission failed. Please try again." },
      { status: 500 },
    );
  }
}

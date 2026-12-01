import nodemailer, { type Transporter } from "nodemailer";

import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

type SendEmailParams = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

type EmailDetailRow = {
  label: string;
  value: string;
};

type SendAuthEmailParams = {
  to: string;
  subject: string;
  preheader?: string;
  badge?: string;
  greeting?: string;
  heading: string;
  description: string;
  details?: EmailDetailRow[];
  actionLabel: string;
  url: string;
  securityNote?: string;
};

const BRAND_NAME = "Veloce";
const BRAND_PRIMARY = "#4f46e5";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const env = getEnv();
  const host = env.SMTP_HOST?.trim();
  if (!host) {
    return null;
  }

  if (cachedTransporter) {
    return cachedTransporter;
  }

  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS;

  cachedTransporter = nodemailer.createTransport({
    host,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    ...(user && pass ? { auth: { user, pass } } : {}),
  });

  return cachedTransporter;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Send a transactional email via the configured SMTP server.
 * Logs a warning in non-production when `SMTP_HOST` is unset.
 */
export async function sendEmail({ to, subject, text, html }: SendEmailParams) {
  const env = getEnv();
  const transporter = getTransporter();

  if (!transporter) {
    if (env.NODE_ENV === "production") {
      throw new Error("SMTP_HOST is not configured");
    }

    logger.warn({ to, subject }, "SMTP_HOST is not set; skipping email send");
    return;
  }

  const from = env.EMAIL_FROM ?? "no-reply@localhost";

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}

/**
 * Send a polished, Gmail-compatible transactional email for authentication
 * and workspace actions (verification, password reset, org invitations).
 */
export async function sendAuthEmail({
  to,
  subject,
  preheader,
  badge,
  greeting,
  heading,
  description,
  details,
  actionLabel,
  url,
  securityNote = "If you did not request this email, you can safely ignore it.",
}: SendAuthEmailParams) {
  const safePreheader = escapeHtml(preheader ?? description);
  const safeBadge = badge ? escapeHtml(badge) : "";
  const safeGreeting = greeting ? escapeHtml(greeting) : "";
  const safeHeading = escapeHtml(heading);
  const safeDescription = escapeHtml(description);
  const safeActionLabel = escapeHtml(actionLabel);
  const safeUrl = escapeHtml(url);
  const safeSecurityNote = escapeHtml(securityNote);
  const safeTo = escapeHtml(to);
  const safeBrand = escapeHtml(BRAND_NAME);

  const detailText = details?.length
    ? `\n\n${details.map((item) => `${item.label}: ${item.value}`).join("\n")}`
    : "";

  const text = [
    `${BRAND_NAME} — ${heading}`,
    greeting ? `\n${greeting}` : "",
    `\n${description}${detailText}`,
    `\n${actionLabel}: ${url}`,
    `\n${securityNote}`,
  ]
    .filter(Boolean)
    .join("\n");

  const detailsHtml = details?.length
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin: 20px 0; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;">
        <tbody>
          ${details
            .map(
              (item, index) => `
            <tr>
              <td style="padding: 10px 16px; font-size: 13px; color: #64748b; width: 40%; ${index > 0 ? "border-top: 1px solid #e2e8f0;" : ""}">
                ${escapeHtml(item.label)}
              </td>
              <td style="padding: 10px 16px; font-size: 13px; font-weight: 600; color: #0f172a; text-align: right; ${index > 0 ? "border-top: 1px solid #e2e8f0;" : ""}">
                ${escapeHtml(item.value)}
              </td>
            </tr>
          `
            )
            .join("")}
        </tbody>
      </table>
    `
    : "";

  const html = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; -webkit-font-smoothing: antialiased;">
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all;">
      ${safePreheader}
    </div>

    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9; padding: 36px 16px;">
      <tbody>
        <tr>
          <td align="center">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 560px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);">
              <tbody>
                <!-- Brand Header -->
                <tr>
                  <td style="padding: 24px 32px; border-bottom: 1px solid #e2e8f0; background-color: #ffffff;">
                    <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                      <tbody>
                        <tr>
                          <td style="vertical-align: middle;">
                            <span style="display: inline-block; width: 28px; height: 28px; line-height: 28px; text-align: center; background-color: ${BRAND_PRIMARY}; color: #ffffff; border-radius: 8px; font-weight: 700; font-size: 14px; vertical-align: middle; margin-right: 10px;">V</span>
                            <span style="font-size: 16px; font-weight: 700; color: #0f172a; letter-spacing: -0.01em; vertical-align: middle;">${safeBrand}</span>
                          </td>
                          ${
                            safeBadge
                              ? `<td align="right" style="vertical-align: middle;">
                                   <span style="display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 600; color: ${BRAND_PRIMARY}; background-color: #eef2ff; border-radius: 9999px;">
                                     ${safeBadge}
                                   </span>
                                 </td>`
                              : ""
                          }
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>

                <!-- Main Body -->
                <tr>
                  <td style="padding: 32px;">
                    ${
                      safeGreeting
                        ? `<p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 500; color: #475569;">${safeGreeting}</p>`
                        : ""
                    }
                    <h1 style="margin: 0 0 12px 0; font-size: 22px; line-height: 1.3; font-weight: 700; color: #0f172a; letter-spacing: -0.02em;">
                      ${safeHeading}
                    </h1>
                    <p style="margin: 0; font-size: 15px; line-height: 1.65; color: #334155;">
                      ${safeDescription}
                    </p>

                    ${detailsHtml}

                    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 26px 0;">
                      <tbody>
                        <tr>
                          <td style="border-radius: 8px; background-color: ${BRAND_PRIMARY};">
                            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 13px 26px; font-size: 14px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 8px;">
                              ${safeActionLabel}
                            </a>
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div style="margin-top: 24px; padding: 14px 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px;">
                      <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 600; color: #475569;">
                        Button not working? Copy and paste this link into your browser:
                      </p>
                      <p style="margin: 0; font-size: 12px; line-height: 1.5; color: ${BRAND_PRIMARY}; word-break: break-all;">
                        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color: ${BRAND_PRIMARY}; text-decoration: underline;">${safeUrl}</a>
                      </p>
                    </div>

                    <p style="margin: 22px 0 0 0; font-size: 12px; line-height: 1.6; color: #64748b;">
                      ${safeSecurityNote}
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="padding: 18px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0;">
                    <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #64748b;">
                      ${safeBrand} · Sent to <span style="color: #334155; font-weight: 500;">${safeTo}</span>
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  </body>
</html>
  `.trim();

  await sendEmail({ to, subject, text, html });
}

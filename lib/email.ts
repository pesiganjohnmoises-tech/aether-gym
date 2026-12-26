import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import type { GymInfo } from "@/lib/content";

export type InquiryEmail = {
  name: string;
  phone: string;
  email: string;
  interestLabel: string;
  message: string;
};

const FALLBACK_SITE_URL = "https://aethergym-tagudin.vercel.app";

let transporter: Transporter | null = null;

function getTransporter(user: string, pass: string) {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

function escapeHtml(value: string): string {
  const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (char) => map[char]);
}

function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function receivedAt(): string {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());
}

/**
 * Emails the gym about a new inquiry using Gmail SMTP (App Password).
 * Returns true when sent. Missing config or send errors are logged and never
 * thrown, so a saved inquiry is never lost because email failed.
 */
export async function sendInquiryEmail(inquiry: InquiryEmail, gym: Pick<GymInfo, "name" | "email">): Promise<boolean> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const to = process.env.INQUIRY_EMAIL || gym.email;

  if (!user || !pass) {
    console.warn("Inquiry email skipped: GMAIL_USER / GMAIL_APP_PASSWORD are not set.");
    return false;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_SITE_URL;
  const adminLink = `${siteUrl.replace(/\/$/, "")}/admin/leads`;
  const received = `${receivedAt()} (Philippine time)`;
  const subject = `New inquiry: ${singleLine(inquiry.name)} — ${singleLine(inquiry.interestLabel)}`;
  const email = inquiry.email || "(not provided)";
  const message = inquiry.message || "(no message)";

  const text = [
    `New membership inquiry from the ${gym.name} website.`,
    "",
    `Name: ${inquiry.name}`,
    `Mobile: ${inquiry.phone}`,
    `Email: ${email}`,
    `Interested in: ${inquiry.interestLabel}`,
    `Received: ${received}`,
    "",
    "Message:",
    message,
    "",
    `View all inquiries: ${adminLink}`,
  ].join("\n");

  const row = (label: string, value: string) =>
    `<tr><td style="padding:10px 14px;border-bottom:1px solid #e7e2d8;font:600 11px/16px Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;color:#8a6d3b;white-space:nowrap;vertical-align:top;">${label}</td>` +
    `<td style="padding:10px 14px;border-bottom:1px solid #e7e2d8;font:15px/22px Arial,sans-serif;color:#1c1b19;">${escapeHtml(value)}</td></tr>`;

  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f4f1ea;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e0d9c9;">
    <tr><td style="padding:22px 24px;background:#0b0b0e;color:#ece8de;font:700 20px/26px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;">
      ${escapeHtml(gym.name)} <span style="color:#d4b270;">· New inquiry</span>
    </td></tr>
    <tr><td style="padding:18px 24px 4px;font:15px/23px Arial,sans-serif;color:#57534b;">
      Someone just sent an inquiry through the website. Reply directly to this email to contact them (if they left an email address), or call/text their mobile number.
    </td></tr>
    <tr><td style="padding:14px 10px 6px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${row("Name", inquiry.name)}
        ${row("Mobile", inquiry.phone)}
        ${row("Email", email)}
        ${row("Interested in", inquiry.interestLabel)}
        ${row("Received", received)}
      </table>
    </td></tr>
    <tr><td style="padding:12px 24px 4px;font:600 11px/16px Arial,sans-serif;letter-spacing:1.2px;text-transform:uppercase;color:#8a6d3b;">Message</td></tr>
    <tr><td style="padding:4px 24px 20px;font:15px/24px Arial,sans-serif;color:#1c1b19;white-space:pre-wrap;">${escapeHtml(message)}</td></tr>
    <tr><td style="padding:18px 24px;background:#faf8f3;border-top:1px solid #e7e2d8;font:13px/20px Arial,sans-serif;color:#57534b;">
      <a href="${escapeHtml(adminLink)}" style="color:#8a6d3b;font-weight:bold;">Open the inquiries inbox</a>
      &nbsp;·&nbsp; ${escapeHtml(adminLink)}
    </td></tr>
  </table>
</body></html>`;

  try {
    const info = await getTransporter(user, pass).sendMail({
      from: `"${singleLine(gym.name)} Website" <${user}>`,
      to,
      replyTo: inquiry.email ? { name: inquiry.name, address: inquiry.email } : undefined,
      subject,
      text,
      html,
    });
    console.log(`Inquiry email sent to ${to} (${info.messageId})`);
    return true;
  } catch (err) {
    console.error("Failed to send inquiry email:", err);
    return false;
  }
}

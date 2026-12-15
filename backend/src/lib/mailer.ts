import nodemailer, { type Transporter } from "nodemailer";
import { config } from "../config.js";
import { logger } from "./logger.js";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  if (!transporter) {
    transporter = config.isTest
      ? nodemailer.createTransport({ jsonTransport: true })
      : nodemailer.createTransport({
          host: config.SMTP_HOST,
          port: config.SMTP_PORT,
          secure: config.SMTP_SECURE,
          auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
        });
  }
  return transporter;
}

let warnedDisabled = false;

export async function sendMail(message: MailMessage): Promise<void> {
  if (!config.isTest && !config.emailEnabled) {
    // No SMTP server configured: in-app notifications still work, emails are skipped.
    if (!warnedDisabled) {
      logger.warn("SMTP_HOST is not set: outgoing emails are disabled and will be skipped");
      warnedDisabled = true;
    }
    logger.info({ subject: message.subject }, "email skipped (email disabled)");
    return;
  }
  await getTransporter().sendMail({ from: config.MAIL_FROM, ...message });
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Builds a plain, accessible transactional email with an optional call-to-action link. */
export function renderEmail(opts: { heading: string; paragraphs: string[]; cta?: { label: string; url: string } }): {
  text: string;
  html: string;
} {
  const text = [opts.heading, "", ...opts.paragraphs, ...(opts.cta ? ["", `${opts.cta.label}: ${opts.cta.url}`] : [])].join(
    "\n",
  );
  const html = `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:Arial,Helvetica,sans-serif;color:#1d2433">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:32px">
<tr><td style="font-size:20px;font-weight:bold;color:#3949ab;padding-bottom:16px">EventHub</td></tr>
<tr><td style="font-size:18px;font-weight:bold;padding-bottom:12px">${escapeHtml(opts.heading)}</td></tr>
${opts.paragraphs.map((p) => `<tr><td style="font-size:15px;line-height:1.5;padding-bottom:12px">${escapeHtml(p)}</td></tr>`).join("")}
${
  opts.cta
    ? `<tr><td style="padding-top:8px"><a href="${escapeHtml(opts.cta.url)}" style="display:inline-block;background:#3949ab;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${escapeHtml(opts.cta.label)}</a></td></tr>`
    : ""
}
</table></td></tr></table></body></html>`;
  return { text, html };
}

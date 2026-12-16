import "dotenv/config";
import { createTransport, type SendMailOptions } from "nodemailer";

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT);
  const username = process.env.SMTP_USERNAME?.trim();
  const password = process.env.SMTP_PASSWORD;
  const displayName = process.env.SMTP_DISPLAY_NAME?.trim() || username;
  const encryption = process.env.SMTP_ENCRYPTION?.trim().toLowerCase();

  if (
    !host ||
    !username ||
    !password ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("SMTP configuration is incomplete or invalid.");
  }

  let secure = false;
  let requireTLS = false;

  if (encryption === "ssl" || encryption === "smtps") {
    secure = true;
  } else if (encryption === "tls" || encryption === "starttls") {
    requireTLS = true;
  } else if (encryption === "none") {
    secure = false;
  } else if (encryption) {
    throw new Error("SMTP_ENCRYPTION must be tls, ssl, or none.");
  } else if (port === 465) {
    secure = true;
  } else if (port === 587) {
    requireTLS = true;
  } else {
    throw new Error(
      "Set SMTP_ENCRYPTION for SMTP ports other than 465 or 587.",
    );
  }

  return { host, port, username, password, displayName, secure, requireTLS };
}

export async function sendEmailSafely(input: SendEmailInput): Promise<void> {
  await sendEmail(input);
}

export async function sendEmail(input: SendEmailInput) {
  try {
    const config = getSmtpConfig();
    const transporter = createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: config.requireTLS,
      auth: {
        user: config.username,
        pass: config.password,
      },
      tls: { minVersion: "TLSv1.2" },
    });

    const options: SendMailOptions = {
      from: { name: config.displayName, address: config.username },
      to: input.to,
      subject: input.subject,
      text: input.text,
      ...(input.html ? { html: input.html } : {}),
      ...(input.replyTo ? { replyTo: input.replyTo } : {}),
    };

    const result = await transporter.sendMail(options);
    return {
      messageId: result.messageId,
      accepted: result.accepted,
      rejected: result.rejected,
    };
  } catch (error) {
    console.error("Failed to send email:", error);
  }
}

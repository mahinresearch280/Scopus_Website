import "server-only";
import nodemailer from "nodemailer";
import type { SendMailOptions } from "nodemailer";
import { getSettings } from "@/lib/settings";

export interface ContactEmailContent {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactEmailDelivery {
  enabled: boolean;
  labNotified: boolean;
  senderAcknowledged: boolean;
}

export interface ApplicationEmailDelivery {
  enabled: boolean;
  sent: boolean;
}

type ContactMail = Pick<SendMailOptions, "from" | "to" | "replyTo" | "subject" | "text">;
type MailSender = (mail: ContactMail) => Promise<unknown>;

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  from: string;
  user?: string;
  password?: string;
}

const notConfigured = (): ContactEmailDelivery => ({
  enabled: false,
  labNotified: false,
  senderAcknowledged: false,
});

function smtpConfigFromEnvironment(): SmtpConfig | undefined {
  const host = process.env.SMTP_HOST?.trim() ?? "";
  const from = process.env.SMTP_FROM?.trim() ?? "";
  const user = process.env.SMTP_USER?.trim() ?? "";
  const password = process.env.SMTP_PASSWORD ?? "";

  if (!host && !from && !user && !password) return undefined;
  if (!host || !from) throw new Error("SMTP_HOST and SMTP_FROM are required to enable contact email.");
  if (Boolean(user) !== Boolean(password)) throw new Error("SMTP_USER and SMTP_PASSWORD must be configured together.");

  const port = Number(process.env.SMTP_PORT || "587");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("SMTP_PORT must be a valid port number.");

  const secureSetting = process.env.SMTP_SECURE?.trim().toLowerCase();
  if (secureSetting && secureSetting !== "true" && secureSetting !== "false") {
    throw new Error("SMTP_SECURE must be true or false.");
  }

  return {
    host,
    port,
    secure: secureSetting ? secureSetting === "true" : port === 465,
    from,
    ...(user ? { user, password } : {}),
  };
}

export async function deliverContactEmails(
  content: ContactEmailContent,
  labName: string,
  from: string,
  to: string,
  sendMail: MailSender,
): Promise<ContactEmailDelivery> {
  const attempt = async (kind: "lab notification" | "sender acknowledgement", mail: ContactMail) => {
    try {
      await sendMail(mail);
      return true;
    } catch (error) {
      console.error(`[contact-email] ${kind} failed`, error);
      return false;
    }
  };

  const [labNotified, senderAcknowledged] = await Promise.all([
    attempt("lab notification", {
      from,
      to,
      replyTo: content.email,
      subject: "New contact form message",
      text: [
        `A new message was submitted to ${labName}.`,
        "",
        `Name: ${content.name}`,
        `Email: ${content.email}`,
        `Subject: ${content.subject}`,
        "",
        content.message,
      ].join("\n"),
    }),
    attempt("sender acknowledgement", {
      from,
      to: content.email,
      subject: `We received your message to ${labName}`,
      text: `Hello ${content.name},\n\nThank you for contacting ${labName}. We received your message and will review it. This is an automatic acknowledgement; please do not reply to this email address.`,
    }),
  ]);

  return { enabled: true, labNotified, senderAcknowledged };
}

export async function sendContactEmails(content: ContactEmailContent): Promise<ContactEmailDelivery> {
  if (process.env.NODE_ENV === "test") return notConfigured();

  try {
    const config = smtpConfigFromEnvironment();
    if (!config) return notConfigured();

    const settings = await getSettings();
    if (!settings.contactEmail) return notConfigured();

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      ...(config.user ? { auth: { user: config.user, pass: config.password } } : {}),
    });

    return await deliverContactEmails(
      content,
      settings.labName,
      config.from,
      settings.contactEmail,
      (mail) => transporter.sendMail(mail),
    );
  } catch (error) {
    console.error("[contact-email] configuration failed", error);
    return { enabled: true, labNotified: false, senderAcknowledged: false };
  }
}

export async function sendApplicationConfirmation(name: string, email: string, projectTitle: string): Promise<ApplicationEmailDelivery> {
  if (process.env.NODE_ENV === "test") return { enabled: false, sent: false };

  try {
    const config = smtpConfigFromEnvironment();
    if (!config) return { enabled: false, sent: false };
    const settings = await getSettings();
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      ...(config.user ? { auth: { user: config.user, pass: config.password } } : {}),
    });
    await transporter.sendMail({
      from: config.from,
      to: email,
      subject: `Application received by ${settings.labName}`,
      text: [
        `Hello ${name},`,
        "",
        `We received your application for "${projectTitle}" at ${settings.labName}. The research team will review it.`,
        "",
        "Submitting an application does not guarantee authorship. Authorship depends on real scholarly contribution.",
      ].join("\n"),
    });
    return { enabled: true, sent: true };
  } catch (error) {
    console.error("[application-email] confirmation failed", error);
    return { enabled: true, sent: false };
  }
}

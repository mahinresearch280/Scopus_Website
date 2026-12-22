"use server";

import { fieldErrorsOf, type ActionResult } from "@/lib/action-result";
import { sendContactEmails, type ContactEmailDelivery } from "@/lib/contact-email";
import { prisma } from "@/lib/prisma";
import { clientKey, consume, hashKey } from "@/lib/rate-limit";
import { contactSchema, type ContactInput } from "@/lib/validations/content";

const MIN_FILL_MS = 2500;

export async function sendContactMessage(raw: ContactInput): Promise<ActionResult<ContactEmailDelivery>> {
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrorsOf(parsed.error) };
  const { website, startedAt, ...message } = parsed.data;

  // Bots get the same answer as people, so they learn nothing from it.
  if (website || Date.now() - startedAt < MIN_FILL_MS) {
    return { ok: true, data: { enabled: false, labNotified: false, senderAcknowledged: false } };
  }

  const client = await clientKey();
  const allowed =
    (!client || (await consume("contactPerClient", client))) &&
    (await consume("contactPerEmail", hashKey(message.email.toLowerCase()))) &&
    (await consume("contactGlobal", "all"));
  if (!allowed) return { ok: false, error: "Too many messages have been sent recently. Try again in an hour." };

  try {
    await prisma.contactMessage.create({ data: message });
  } catch (error) {
    console.error("[contact]", error);
    return { ok: false, error: "Your message could not be saved. Try again in a moment." };
  }

  return { ok: true, data: await sendContactEmails(message) };
}

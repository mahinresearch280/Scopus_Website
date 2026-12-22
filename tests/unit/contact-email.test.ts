import { afterEach, describe, expect, it, vi } from "vitest";
import { deliverContactEmails } from "@/lib/contact-email";

const content = {
  name: "Visitor",
  email: "visitor@example.test",
  subject: "Research collaboration",
  message: "I would like to discuss a research collaboration.",
};

afterEach(() => vi.restoreAllMocks());

describe("contact email delivery", () => {
  it("notifies the lab and acknowledges the sender", async () => {
    const sendMail = vi.fn(async () => undefined);
    const result = await deliverContactEmails(content, "SCOPUS Lab", "lab@example.test", "inbox@example.test", sendMail);

    expect(result).toEqual({ enabled: true, labNotified: true, senderAcknowledged: true });
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: "inbox@example.test",
      replyTo: "visitor@example.test",
      text: expect.stringContaining("I would like to discuss a research collaboration."),
    }));
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: "visitor@example.test",
      text: expect.stringContaining("We received your message"),
    }));
  });

  it("reports partial delivery and still attempts the acknowledgement", async () => {
    const sendMail = vi.fn()
      .mockRejectedValueOnce(new Error("SMTP unavailable"))
      .mockResolvedValueOnce(undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const result = await deliverContactEmails(content, "SCOPUS Lab", "lab@example.test", "inbox@example.test", sendMail);

    expect(result).toEqual({ enabled: true, labNotified: false, senderAcknowledged: true });
    expect(sendMail).toHaveBeenCalledTimes(2);
  });
});

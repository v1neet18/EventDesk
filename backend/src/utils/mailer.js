import nodemailer from "nodemailer";

export async function sendRegistrationConfirmation({ recipient, confirmationId, eventName, ticketName }) {
  if (!recipient) return "no-email";

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  const port = Number(SMTP_PORT || 587);
  if (!SMTP_HOST || !SMTP_FROM || Boolean(SMTP_USER) !== Boolean(SMTP_PASS)
    || !Number.isInteger(port) || port < 1 || port > 65535) {
    return "unavailable";
  }

  try {
    const transport = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: Boolean(SMTP_USER) && port !== 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });

    await transport.sendMail({
      from: SMTP_FROM,
      to: recipient,
      subject: "Your EventDesk registration confirmation",
      text: [
        `You're registered for ${eventName}.`,
        "",
        `Ticket: ${ticketName}`,
        `Registration ID: ${confirmationId}`,
        "",
        "Keep this email for your records.",
      ].join("\n"),
    });
    return "sent";
  } catch {
    console.warn("Registration confirmed, but the SMTP delivery attempt failed.");
    return "failed";
  }
}

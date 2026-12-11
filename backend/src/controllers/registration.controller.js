import { sendRegistrationConfirmation } from "../utils/mailer.js";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";
import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getAvailability } from "../utils/registrationAvailability.js";

const registrationSchema = z.object({
  ticketKey: z.uuid(),
  answers: z.record(z.uuid(), z.union([z.string().max(4000), z.array(z.string().max(100)).max(20)])),
});

const answerSchemas = {
  text: z.string().max(400),
  textarea: z.string().max(4000),
  email: z.email().max(254),
  phone: z.string().regex(/^\+?[0-9]{7,15}$/),
  number: z.string().refine((value) => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value))),
  date: z.iso.date(),
};

function readAnswers(fields, submitted) {
  const answers = [];
  const errors = [];

  for (const { key, label, required, type, options } of fields) {
    const raw = submitted[key];
    const value = typeof raw === "string" ? raw.trim() : raw;
    if (value === undefined || value === "" || (Array.isArray(value) && !value.length)) {
      if (required) errors.push({ field: key, message: `${label} is required.` });
      continue;
    }

    let valid;
    if (type === "checkbox") {
      valid = Array.isArray(value) && new Set(value).size === value.length && value.every((option) => options.includes(option));
    } else if (type === "select" || type === "radio") {
      valid = typeof value === "string" && options.includes(value);
    } else {
      valid = answerSchemas[type]?.safeParse(value).success;
    }

    if (valid) answers.push({ key, label, type, value });
    else errors.push({ field: key, message: `Enter a valid answer for ${label}.` });
  }

  if (errors.length) throw new ApiError(400, "Check your registration details.", errors);
  return answers;
}

export const registerParticipant = asyncHandler(async (req, res) => {
  const input = registrationSchema.safeParse(req.body);
  if (!input.success) throw new ApiError(400, "Select a ticket and enter your registration details.");

  const confirmationId = randomUUID();
  const result = await mongoose.connection.transaction(async (session) => {
    const event = await Event.findOne({ slug: req.params.slug, status: "published" }).session(session).lean();
    if (!event) throw new ApiError(404, "This event page is unavailable.");
    if (!event.ticketSettings || !event.registrationFields?.length) {
      throw new ApiError(409, "Registration is unavailable for this event.");
    }

    const availability = await getAvailability(event, session);
    if (availability.state !== "open") {
      throw new ApiError(409, availability.state === "sold-out" ? "This event is sold out." : "Registration is not open.");
    }

    const ticket = availability.tickets.find(({ key }) => key === input.data.ticketKey);
    if (!ticket) throw new ApiError(400, "Select a valid ticket category.");
    if (!ticket.remaining) throw new ApiError(409, "This ticket category is sold out.");

    const answers = readAnswers(event.registrationFields, input.data.answers);

    // Make every reservation write the same event so competing transactions retry.
    const lock = await Event.updateOne({
      _id: event._id,
      status: "published",
      registrationClosed: { $ne: true },
      "ticketSettings.opensAt": { $lte: new Date() },
      "ticketSettings.closesAt": { $gt: new Date() },
    }, { $inc: { registrationVersion: 1 } }, { session });
    if (!lock.matchedCount) throw new ApiError(409, "Registration is not open.");

    await Registration.create([{
      confirmationId,
      event: event._id,
      ticketKey: ticket.key,
      ticketName: ticket.name,
      answers,
    }], { session });

    const recipient = answers.find(({ type }) => type === "email")?.value;
    return { confirmationId, eventName: event.name, ticketName: ticket.name, recipient };
  });

  const { recipient, ...registration } = result;
  const emailStatus = await sendRegistrationConfirmation({ ...registration, recipient });

  return res.status(201).json(
    new ApiResponse(201, { registration: { ...registration, emailStatus } }, "Registration confirmed."),
  );
});

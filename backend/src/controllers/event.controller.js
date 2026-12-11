import { readImageForm } from "../middleware/landingUpload.middleware.js";
import { getAvailability } from "../utils/registrationAvailability.js";
import { removeImage, uploadImage } from "../utils/cloudinary.js";
import { z } from "zod";
import Event from "../models/event.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const eventSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(4000),
  category: z.string().trim().min(1).max(80),
  mode: z.enum(["online", "offline"]),
  location: z.string().trim().min(1).max(300),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  organizerName: z.string().trim().min(1).max(120),
  contactEmail: z.string().trim().email().max(254),
}).refine(({ startsAt, endsAt }) => Date.parse(endsAt) > Date.parse(startsAt), {
  path: ["endsAt"],
  message: "The end time must be after the start time.",
});

const eventFields = "name description category mode location startsAt endsAt organizerName contactEmail logoUrl status createdAt";

export const listEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organization: req.organization.id })
    .select(eventFields)
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json(new ApiResponse(200, { events }));
});

export const createEvent = asyncHandler(async (req, res) => {
  const result = eventSchema.safeParse(readImageForm(req, "details"));

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw new ApiError(400, "Check your event details.", errors);
  }

  const logo = req.file ? await uploadImage(req.file.buffer, "eventdesk/event-logos") : null;
  let event;
  try {
    event = await Event.create({
      ...result.data,
      organization: req.organization.id,
      ...(logo ? { logoUrl: logo.secure_url, logoPublicId: logo.public_id } : {}),
    });
  } catch (error) {
    if (logo) await removeImage(logo.public_id);
    throw error;
  }

  return res.status(201).json(new ApiResponse(201, { event }, "Draft created."));
});

const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a six-digit hex color.");
const landingSchema = z.object({
  heading: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(4000),
  highlights: z.string().trim().max(1200),
  bannerUrl: z.union([z.literal(""), z.string().max(2048).url().refine((url) => url.startsWith("https://"), "Use an HTTPS image URL.")]),
  accentColor: color,
  backgroundColor: color,
  font: z.enum(["system", "serif", "mono"]),
  sections: z.array(z.object({
    key: z.uuid(),
    type: z.enum(["about", "schedule", "speakers", "sponsors", "venue", "faq", "contact"]),
    heading: z.string().trim().min(1).max(120),
    content: z.string().trim().max(4000),
  })).max(12).refine(
    (sections) => new Set(sections.map(({ key }) => key)).size === sections.length,
    "Section IDs must be unique.",
  ),
});

export function ownedEvent(req) {
  const { eventId } = req.params;
  if (!/^[a-f0-9]{24}$/i.test(eventId)) throw new ApiError(404, "Event not found.");
  return { _id: eventId, organization: req.organization.id };
}

export const getLanding = asyncHandler(async (req, res) => {
  const event = await Event.findOne(ownedEvent(req)).select(`${eventFields} landing`).lean();
  if (!event) throw new ApiError(404, "Event not found.");

  const { landing, ...details } = event;
  return res.status(200).json(new ApiResponse(200, { event: details, landing }));
});

export const saveLanding = asyncHandler(async (req, res) => {
  const filter = ownedEvent(req);
  const result = landingSchema.safeParse(readImageForm(req, "landing"));
  if (!result.success) {
    throw new ApiError(400, "Check your landing page details.", result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })));
  }

  const existing = await Event.findOne(filter).select("landing.bannerUrl landingBannerPublicId").lean();
  if (!existing) throw new ApiError(404, "Event not found.");

  const uploaded = req.file ? await uploadImage(req.file.buffer) : null;
  const landing = { ...result.data };

  if (uploaded) landing.bannerUrl = uploaded.secure_url;

  const publicId = uploaded?.public_id
    ?? (landing.bannerUrl === existing.landing?.bannerUrl ? existing.landingBannerPublicId : "");

  let previous;
  try {
    const currentBanner = existing.landingBannerPublicId || { $in: [null, ""] };
    previous = await Event.findOneAndUpdate({ ...filter, landingBannerPublicId: currentBanner }, {
      $set: { landing, landingBannerPublicId: publicId ?? "" },
    }, { returnDocument: "before" }).select("landingBannerPublicId").lean();
    if (!previous) throw new ApiError(409, "The banner changed while you were editing. Reload the page and try again.");
  } catch (error) {
    if (uploaded) await removeImage(uploaded.public_id);
    throw error;
  }

  if (previous.landingBannerPublicId !== publicId) {
    await removeImage(previous.landingBannerPublicId);
  }

  return res.status(200).json(new ApiResponse(200, { landing }, "Landing page saved."));
});

const choiceTypes = new Set(["select", "radio", "checkbox"]);

const registrationFieldSchema = z.object({
  key: z.uuid(),
  label: z.string().trim().min(1).max(100),
  type: z.enum(["text", "textarea", "email", "phone", "number", "select", "radio", "checkbox", "date"]),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(100)).max(20),
}).superRefine(({ type, options }, context) => {
  if (choiceTypes.has(type) && !options.length) {
    context.addIssue({ code: "custom", path: ["options"], message: "Add at least one option for choice fields." });
  }
  if (!choiceTypes.has(type) && options.length) {
    context.addIssue({ code: "custom", path: ["options"], message: "This field type does not accept options." });
  }
  if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
    context.addIssue({ code: "custom", path: ["options"], message: "Choice options must be unique." });
  }
});

const registrationFormSchema = z.object({
  fields: z.array(registrationFieldSchema).min(1).max(20).refine(
    (fields) => new Set(fields.map(({ key }) => key)).size === fields.length,
    "Field IDs must be unique.",
  ),
});

export const getRegistrationForm = asyncHandler(async (req, res) => {
  const event = await Event.findOne(ownedEvent(req)).select("name registrationFields").lean();
  if (!event) throw new ApiError(404, "Event not found.");

  const { registrationFields, ...details } = event;
  return res.status(200).json(new ApiResponse(200, { event: details, fields: registrationFields ?? null }));
});

export const saveRegistrationForm = asyncHandler(async (req, res) => {
  const filter = ownedEvent(req);
  const result = registrationFormSchema.safeParse(req.body);
  if (!result.success) {
    throw new ApiError(400, "Check your registration form.", result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })));
  }

  const event = await Event.findOneAndUpdate(filter, { $set: { registrationFields: result.data.fields } }, {
    returnDocument: "after",
  }).select("registrationFields").lean();
  if (!event) throw new ApiError(404, "Event not found.");

  return res.status(200).json(new ApiResponse(200, { fields: event.registrationFields }, "Registration form saved."));
});

const capacity = z.number().int().min(1).max(100000);
const ticketSettingsSchema = z.object({
  categories: z.array(z.object({
    key: z.uuid(),
    name: z.string().trim().min(1).max(80),
    quantity: capacity,
  })).min(1).max(20),
  maxRegistrations: capacity,
  opensAt: z.iso.datetime({ offset: true }),
  closesAt: z.iso.datetime({ offset: true }),
}).superRefine(({ categories, opensAt, closesAt }, context) => {
  if (Date.parse(closesAt) <= Date.parse(opensAt)) {
    context.addIssue({ code: "custom", path: ["closesAt"], message: "Registration must close after it opens." });
  }

  if (new Set(categories.map(({ name }) => name.toLowerCase())).size !== categories.length) {
    context.addIssue({ code: "custom", path: ["categories"], message: "Ticket category names must be unique." });
  }

  if (new Set(categories.map(({ key }) => key)).size !== categories.length) {
    context.addIssue({ code: "custom", path: ["categories"], message: "Ticket category IDs must be unique." });
  }
});

export const getTickets = asyncHandler(async (req, res) => {
  const event = await Event.findOne(ownedEvent(req)).select("name ticketSettings").lean();
  if (!event) throw new ApiError(404, "Event not found.");

  const { ticketSettings, ...details } = event;
  return res.status(200).json(new ApiResponse(200, { event: details, tickets: ticketSettings ?? null }));
});

export const saveTickets = asyncHandler(async (req, res) => {
  const filter = ownedEvent(req);
  const result = ticketSettingsSchema.safeParse(req.body);
  if (!result.success) {
    throw new ApiError(400, "Check your ticket settings.", result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })));
  }

  const event = await Event.findOneAndUpdate(filter, { $set: { ticketSettings: result.data } }, {
    returnDocument: "after",
  }).select("ticketSettings").lean();
  if (!event) throw new ApiError(404, "Event not found.");

  return res.status(200).json(new ApiResponse(200, { tickets: event.ticketSettings }, "Ticket settings saved."));
});

const publicationFields = "name status slug registrationClosed landing.heading registrationFields.key ticketSettings.categories.key";

function publicationInfo(event) {
  return {
    name: event.name,
    status: event.status,
    slug: event.slug,
    registrationClosed: Boolean(event.registrationClosed),
    ready: {
      landing: Boolean(event.landing?.heading),
      registration: Boolean(event.registrationFields?.length),
      tickets: Boolean(event.ticketSettings?.categories?.length),
    },
  };
}

export const getPublication = asyncHandler(async (req, res) => {
  const event = await Event.findOne(ownedEvent(req)).select(publicationFields).lean();
  if (!event) throw new ApiError(404, "Event not found.");

  return res.status(200).json(new ApiResponse(200, { publication: publicationInfo(event) }));
});

function eventSlugBase(name) {
  return name.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 64)
    .replace(/^-+|-+$/g, "") || "event";
}

async function updatePublication(filter, event, status) {
  const legacySlug = event.slug?.endsWith(`-${event._id}`);

  if (status !== "published" || (event.slug && !legacySlug)) {
    return Event.findOneAndUpdate(filter, { $set: { status } }, { returnDocument: "after" })
      .select(publicationFields).lean();
  }

  const base = eventSlugBase(event.name);
  for (let suffix = 1; suffix <= 100; suffix++) {
    const slug = suffix === 1 ? base : `${base}-${suffix}`;
    try {
      return await Event.findOneAndUpdate(filter, { $set: { status, slug } }, { returnDocument: "after" })
        .select(publicationFields).lean();
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.slug) throw error;
    }
  }

  throw new ApiError(409, "Could not assign a public link. Try using a more distinctive event name.");
}

export const setPublication = asyncHandler(async (req, res) => {
  const filter = ownedEvent(req);
  const result = z.object({ published: z.boolean() }).safeParse(req.body);
  if (!result.success) throw new ApiError(400, "Choose whether the event should be published.");

  const event = await Event.findOne(filter).select(publicationFields).lean();
  if (!event) throw new ApiError(404, "Event not found.");

  if (event.status === "cancelled") throw new ApiError(409, "A cancelled event cannot be republished.");
  const status = result.data.published ? "published" : "draft";
  if (status === "published" && Object.values(publicationInfo(event).ready).some((ready) => !ready)) {
    throw new ApiError(409, "Save the landing page, registration form, and ticket settings before publishing.");
  }

  const updated = await updatePublication({ ...filter, status: { $ne: "cancelled" } }, event, status);
  if (!updated) throw new ApiError(404, "Event not found.");

  return res.status(200).json(
    new ApiResponse(200, { publication: publicationInfo(updated) }, status === "published" ? "Event published." : "Event unpublished."),
  );
});

export const getPublicEvent = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 89) {
    throw new ApiError(404, "This event page is unavailable.");
  }

  const event = await Event.findOne({ slug, status: "published" })
    .select("name description category mode location startsAt endsAt organizerName contactEmail logoUrl landing registrationFields ticketSettings registrationClosed")
    .lean();
  if (!event) throw new ApiError(404, "This event page is unavailable.");

  const { _id, registrationClosed, ...details } = event;
  details.availability = await getAvailability(event);
  if (details.mode === "online") delete details.location;

  return res.status(200).json(new ApiResponse(200, { event: details }));
});

export const setRegistrationStatus = asyncHandler(async (req, res) => {
  const filter = ownedEvent(req);
  const result = z.object({ closed: z.boolean() }).safeParse(req.body);
  if (!result.success) throw new ApiError(400, "Choose whether registration should be closed.");

  const updated = await Event.findOneAndUpdate(filter, { $set: { registrationClosed: result.data.closed } }, {
    returnDocument: "after",
  }).select(publicationFields).lean();
  if (!updated) throw new ApiError(404, "Event not found.");

  return res.status(200).json(new ApiResponse(200, { publication: publicationInfo(updated) }));
});

export const getEventDetails = asyncHandler(async (req, res) => {
  const event = await Event.findOne(ownedEvent(req)).select(eventFields).lean();
  if (!event) throw new ApiError(404, "Event not found.");
  return res.status(200).json(new ApiResponse(200, { event }));
});

export const updateEventDetails = asyncHandler(async (req, res) => {
  const filter = ownedEvent(req);
  const result = eventSchema.safeParse(readImageForm(req, "details"));
  if (!result.success) {
    throw new ApiError(400, "Check your event details.", result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })));
  }

  if (req.file && !await Event.exists(filter)) throw new ApiError(404, "Event not found.");
  const logo = req.file ? await uploadImage(req.file.buffer, "eventdesk/event-logos") : null;
  const changes = { ...result.data, ...(logo ? { logoUrl: logo.secure_url, logoPublicId: logo.public_id } : {}) };
  let before;
  try {
    before = await Event.findOneAndUpdate(filter, { $set: changes }, { returnDocument: "before" })
      .select("logoPublicId").lean();
    if (!before) throw new ApiError(404, "Event not found.");
  } catch (error) {
    if (logo) await removeImage(logo.public_id);
    throw error;
  }
  if (logo) await removeImage(before.logoPublicId);
  return res.status(200).json(new ApiResponse(200, null, "Event details saved."));
});

export const cancelEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOneAndUpdate(ownedEvent(req), {
    $set: { status: "cancelled", registrationClosed: true },
  }, { returnDocument: "after" }).select("name status").lean();
  if (!event) throw new ApiError(404, "Event not found.");
  return res.status(200).json(new ApiResponse(200, { event }, "Event cancelled."));
});

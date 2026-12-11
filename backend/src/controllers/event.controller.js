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

const eventFields = "name description category mode location startsAt endsAt organizerName contactEmail status createdAt";

export const listEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organization: req.organization.id })
    .select(eventFields)
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json(new ApiResponse(200, { events }));
});

export const createEvent = asyncHandler(async (req, res) => {
  const result = eventSchema.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    throw new ApiError(400, "Check your event details.", errors);
  }

  const event = await Event.create({
    ...result.data,
    organization: req.organization.id,
  });

  return res.status(201).json(new ApiResponse(201, { event }, "Draft created."));
});

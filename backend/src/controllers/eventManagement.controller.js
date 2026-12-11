import { z } from "zod";
import Event from "../models/event.model.js";
import Registration from "../models/registration.model.js";
import { ownedEvent } from "./event.controller.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const filtersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  ticket: z.uuid().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(5000).default(1),
});

async function eventForOrganizer(req) {
  const event = await Event.findOne(ownedEvent(req)).select("name status startsAt ticketSettings").lean();
  if (!event) throw new ApiError(404, "Event not found.");
  return event;
}

function participantFilter(req, event) {
  const result = filtersSchema.safeParse(req.query);
  if (!result.success || (result.data.from && result.data.to && result.data.from > result.data.to)) {
    throw new ApiError(400, "Check the participant filters.");
  }

  const { search, ticket, from, to, page } = result.data;
  const filter = { event: event._id };
  if (ticket) filter.ticketKey = ticket;

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.answers = { $elemMatch: {
      $or: [{ type: { $in: ["email", "phone"] } }, { label: /name/i }],
      value: { $regex: escaped, $options: "i" },
    } };
  }

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
    if (to) filter.createdAt.$lt = new Date(Date.parse(`${to}T00:00:00.000Z`) + 86400000);
  }

  return { filter, page };
}

export const getOrganizerDashboard = asyncHandler(async (req, res) => {
  const events = await Event.find({ organization: req.organization.id })
    .select("name category status startsAt endsAt createdAt").sort({ createdAt: -1 }).lean();
  const names = new Map(events.map((event) => [String(event._id), event.name]));
  const filter = { event: { $in: events.map(({ _id }) => _id) } };
  const [totalRegistrations, recent] = await Promise.all([
    Registration.countDocuments(filter),
    Registration.find(filter).select("confirmationId event ticketName createdAt")
      .sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  return res.status(200).json(new ApiResponse(200, {
    totals: {
      events: events.length,
      active: events.filter(({ status, endsAt }) => status === "published" && endsAt >= new Date()).length,
      registrations: totalRegistrations,
    },
    events,
    recent: recent.map((row) => ({ ...row, eventName: names.get(String(row.event)) })),
  }));
});

export const listParticipants = asyncHandler(async (req, res) => {
  const event = await eventForOrganizer(req);
  const { filter, page } = participantFilter(req, event);
  const pageSize = 25;
  const [total, rows, counts] = await Promise.all([
    Registration.countDocuments(filter),
    Registration.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    Registration.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: "$ticketKey", ticketName: { $first: "$ticketName" }, count: { $sum: 1 } } },
    ]),
  ]);

  const categories = event.ticketSettings?.categories ?? [];
  const eventLimit = event.ticketSettings?.maxRegistrations ?? 0;
  const totalRegistrations = counts.reduce((sum, { count }) => sum + count, 0);
  const byTicket = new Map(counts.map((row) => [row._id, row]));
  const remainingByCategory = categories.reduce((sum, category) => (
    sum + Math.max(0, category.quantity - (byTicket.get(category.key)?.count ?? 0))
  ), 0);
  const stats = {
    total: totalRegistrations,
    remaining: Math.max(0, Math.min(remainingByCategory, eventLimit - totalRegistrations)),
    categories: [
      ...categories.map(({ key, name }) => ({ key, name, count: byTicket.get(key)?.count ?? 0 })),
      ...counts.filter((row) => !categories.some(({ key }) => key === row._id))
        .map((row) => ({ key: row._id, name: row.ticketName, count: row.count })),
    ],
  };

  return res.status(200).json(new ApiResponse(200, { event, rows, stats, total, page, pageSize }));
});

function csvCell(value) {
  let text = String(value ?? "");
  // Protect CSV consumers from spreadsheet formula execution.
  if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export const exportParticipants = asyncHandler(async (req, res) => {
  const event = await eventForOrganizer(req);
  const { filter } = participantFilter(req, event);

  const columns = await Registration.aggregate([
    { $match: filter },
    { $unwind: "$answers" },
    { $group: { _id: { key: "$answers.key", label: "$answers.label" } } },
    { $sort: { "_id.label": 1, "_id.key": 1 } },
  ]);
  const rows = Registration.find(filter).sort({ createdAt: -1, _id: -1 }).lean().cursor();

  res.status(200);
  res.type("text/csv");
  res.attachment("eventdesk-participants.csv");
  const writeRow = (cells) => res.write(cells.map(csvCell).join(",") + "\r\n");
  const keyFor = ({ key, label }) => JSON.stringify([key, label]);

  try {
    writeRow(["Registration ID", "Ticket", "Registered at (UTC)", ...columns.map(({ _id }) => _id.label)]);
    for await (const row of rows) {
      const values = new Map(row.answers.map((answer) => [keyFor(answer), answer.value]));
      const answers = columns.map(({ _id }) => {
        const value = values.get(keyFor(_id));
        return Array.isArray(value) ? value.join(", ") : value;
      });
      if (!writeRow([row.confirmationId, row.ticketName, row.createdAt.toISOString(), ...answers])) {
        await new Promise((resolve) => {
          function ready() {
            res.off("drain", ready);
            res.off("close", ready);
            resolve();
          }
          res.once("drain", ready);
          res.once("close", ready);
          if (res.destroyed) ready();
        });
      }
      if (res.destroyed) break;
    }
  } finally {
    await rows.close();
  }

  res.end();
});

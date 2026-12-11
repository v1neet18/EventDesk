import Registration from "../models/registration.model.js";

export async function getAvailability(event, session) {
  const { categories, maxRegistrations, opensAt, closesAt } = event.ticketSettings;
  const query = Registration.aggregate([
    { $match: { event: event._id } },
    { $group: { _id: "$ticketKey", count: { $sum: 1 } } },
  ]);
  if (session) query.session(session);
  const counts = await query;
  const byCategory = new Map(counts.map(({ _id, count }) => [_id, count]));
  const used = counts.reduce((sum, { count }) => sum + count, 0);
  const eventRemaining = Math.max(0, maxRegistrations - used);
  const tickets = categories.map(({ key, name, quantity }) => ({
    key,
    name,
    remaining: Math.min(eventRemaining, Math.max(0, quantity - (byCategory.get(key) ?? 0))),
  }));
  // Each category may share the same last event-wide seat.
  const remaining = Math.min(eventRemaining, tickets.reduce((sum, ticket) => sum + ticket.remaining, 0));
  const now = Date.now();
  let state = "open";
  if (event.registrationClosed || now >= new Date(closesAt).getTime()) state = "closed";
  else if (now < new Date(opensAt).getTime()) state = "upcoming";
  else if (!remaining) state = "sold-out";

  return { state, remaining, tickets };
}

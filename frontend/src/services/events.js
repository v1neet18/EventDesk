import { downloadApi, requestApi } from "./api.js";

function participantQuery(filters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value);
  }
  return query.toString();
}

export const eventApi = {
  list: (signal) => requestApi("/events", { signal }),
  landing: (eventId, signal) => requestApi(`/events/${eventId}/landing`, { signal }),
  saveLanding: (eventId, body) => requestApi(`/events/${eventId}/landing`, { method: "PUT", body }),
  registrationForm: (eventId, signal) => requestApi(`/events/${eventId}/registration-form`, { signal }),
  saveRegistrationForm: (eventId, body) => requestApi(`/events/${eventId}/registration-form`, { method: "PUT", body }),
  tickets: (eventId, signal) => requestApi(`/events/${eventId}/tickets`, { signal }),
  saveTickets: (eventId, body) => requestApi(`/events/${eventId}/tickets`, { method: "PUT", body }),
  publication: (eventId, signal) => requestApi(`/events/${eventId}/publication`, { signal }),
  setPublication: (eventId, published) => requestApi(`/events/${eventId}/publication`, { method: "PUT", body: { published } }),
  publicEvent: (slug, signal) => requestApi(`/public/events/${encodeURIComponent(slug)}`, { signal }),
  register: (slug, body) => requestApi(`/public/events/${encodeURIComponent(slug)}/registrations`, { method: "POST", body }),
  setRegistrationStatus: (eventId, closed) => requestApi(`/events/${eventId}/registration-status`, { method: "PUT", body: { closed } }),
  dashboard: (signal) => requestApi("/events/dashboard", { signal }),
  details: (eventId, signal) => requestApi(`/events/${eventId}/details`, { signal }),
  update: (eventId, body) => requestApi(`/events/${eventId}/details`, { method: "PUT", body }),
  cancel: (eventId) => requestApi(`/events/${eventId}/cancel`, { method: "POST" }),
  participants: (eventId, filters, signal) => requestApi(`/events/${eventId}/participants?${participantQuery(filters)}`, { signal }),
  exportParticipants: (eventId, filters) => downloadApi(`/events/${eventId}/participants.csv?${participantQuery(filters)}`),
  create: (body) => requestApi("/events", { method: "POST", body }),
};

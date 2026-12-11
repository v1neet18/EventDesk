import { requestApi } from "./api.js";

export const eventApi = {
  list: (signal) => requestApi("/events", { signal }),
  landing: (eventId, signal) => requestApi(`/events/${eventId}/landing`, { signal }),
  saveLanding: (eventId, body) => requestApi(`/events/${eventId}/landing`, { method: "PUT", body }),
  registrationForm: (eventId, signal) => requestApi(`/events/${eventId}/registration-form`, { signal }),
  saveRegistrationForm: (eventId, body) => requestApi(`/events/${eventId}/registration-form`, { method: "PUT", body }),
  tickets: (eventId, signal) => requestApi(`/events/${eventId}/tickets`, { signal }),
  saveTickets: (eventId, body) => requestApi(`/events/${eventId}/tickets`, { method: "PUT", body }),
  create: (body) => requestApi("/events", { method: "POST", body }),
};

import { requestApi } from "./api.js";

export const eventApi = {
  list: (signal) => requestApi("/events", { signal }),
  landing: (eventId, signal) => requestApi(`/events/${eventId}/landing`, { signal }),
  saveLanding: (eventId, body) => requestApi(`/events/${eventId}/landing`, { method: "PUT", body }),
  create: (body) => requestApi("/events", { method: "POST", body }),
};

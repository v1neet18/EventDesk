import { requestApi } from "./api.js";

export const eventApi = {
  list: (signal) => requestApi("/events", { signal }),
  create: (body) => requestApi("/events", { method: "POST", body }),
};

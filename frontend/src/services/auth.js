import { requestApi } from "./api.js";

export const authApi = {
  signup: (body) => requestApi("/auth/signup", { method: "POST", body }),
  login: (body) => requestApi("/auth/login", { method: "POST", body }),
  session: (signal) => requestApi("/auth/session", { signal }),
  logout: () => requestApi("/auth/logout", { method: "POST" }),
};

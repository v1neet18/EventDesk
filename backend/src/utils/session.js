import { createHash } from "node:crypto";

export const sessionCookieName = "eventdesk_session";
export const sessionMaxAge = 7 * 24 * 60 * 60 * 1000;
export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function readSessionToken(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookieName}=`));
  const token = cookie?.slice(sessionCookieName.length + 1);

  return /^[a-f0-9]{64}$/.test(token ?? "") ? token : null;
}

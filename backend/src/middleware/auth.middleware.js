import Session from "../models/session.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { hashSessionToken, readSessionToken } from "../utils/session.js";

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = readSessionToken(req);
  if (!token) {
    throw new ApiError(401, "Sign in to continue.");
  }

  const session = await Session.findOne({
    tokenHash: hashSessionToken(token),
    expiresAt: { $gt: new Date() },
  }).populate("organization");

  if (!session?.organization) {
    throw new ApiError(401, "Sign in to continue.");
  }

  req.organization = session.organization;
  next();
});

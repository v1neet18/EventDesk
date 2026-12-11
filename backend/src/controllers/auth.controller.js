import { readImageForm } from "../middleware/landingUpload.middleware.js";
import { removeImage, uploadImage } from "../utils/cloudinary.js";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import Organization from "../models/organization.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

import Session from "../models/session.model.js";
import {
  hashSessionToken,
  readSessionToken,
  sessionCookieName,
  sessionCookieOptions,
  sessionMaxAge,
} from "../utils/session.js";

const signupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254).toLowerCase(),
  phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/, {
    message: "Enter 7 to 15 digits, with an optional leading +.",
  }),
  password: z.string().min(8).refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    { message: "Password must be at most 72 bytes." },
  ),
  description: z.string().trim().max(1000).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(1).refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
  ),
});

function organizationProfile(organization) {
  return {
    id: organization.id,
    name: organization.name,
    email: organization.email,
    phone: organization.phone,
    description: organization.description,
    logoUrl: organization.logoUrl,
  };
}

export const signup = asyncHandler(async (req, res) => {
  const result = signupSchema.safeParse(readImageForm(req, "profile"));

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    throw new ApiError(400, "Check your signup details.", errors);
  }

  const { name, email, phone, password, description } = result.data;
  const passwordHash = await bcrypt.hash(password, 12);

  const logo = req.file ? await uploadImage(req.file.buffer, "eventdesk/organization-logos") : null;
  let organization;

  try {
    organization = await Organization.create({
      name,
      email,
      phone,
      passwordHash,
      description,
      ...(logo ? { logoUrl: logo.secure_url } : {}),
    });
  } catch (error) {
    if (logo) await removeImage(logo.public_id);
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new ApiError(409, "An organization with this email already exists.");
    }

    throw error;
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        organization: organizationProfile(organization),
      },
      "Organization created.",
    ),
  );
});

export const login = asyncHandler(async (req, res) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(400, "Enter a valid email and password.");
  }

  const { email, password } = result.data;
  const organization = await Organization.findOne({ email }).select("+passwordHash");
  const validPassword = organization && await bcrypt.compare(password, organization.passwordHash);

  if (!validPassword) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const previousToken = readSessionToken(req);
  if (previousToken) {
    await Session.deleteOne({ tokenHash: hashSessionToken(previousToken) });
  }

  const token = randomBytes(32).toString("hex");

  await Session.create({
    tokenHash: hashSessionToken(token),
    organization: organization.id,
    expiresAt: new Date(Date.now() + sessionMaxAge),
  });

  res.cookie(sessionCookieName, token, {
    ...sessionCookieOptions,
    maxAge: sessionMaxAge,
  });

  return res.status(200).json(
    new ApiResponse(200, { organization: organizationProfile(organization) }, "Signed in."),
  );
});

export const getSession = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(200, { organization: organizationProfile(req.organization) }),
  );
});

export const logout = asyncHandler(async (req, res) => {
  const token = readSessionToken(req);
  if (token) {
    await Session.deleteOne({ tokenHash: hashSessionToken(token) });
  }

  res.clearCookie(sessionCookieName, sessionCookieOptions);
  return res.status(200).json(new ApiResponse(200, null, "Signed out."));
});

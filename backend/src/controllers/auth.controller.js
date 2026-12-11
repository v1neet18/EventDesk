import bcrypt from "bcryptjs";
import { z } from "zod";
import Organization from "../models/organization.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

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

export const signup = asyncHandler(async (req, res) => {
  const result = signupSchema.safeParse(req.body);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));

    throw new ApiError(400, "Check your signup details.", errors);
  }

  const { name, email, phone, password, description } = result.data;
  const passwordHash = await bcrypt.hash(password, 12);

  let organization;

  try {
    organization = await Organization.create({
      name,
      email,
      phone,
      passwordHash,
      description,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new ApiError(409, "An organization with this email already exists.");
    }

    throw error;
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        organization: {
          id: organization.id,
          name: organization.name,
          email: organization.email,
          phone: organization.phone,
          description: organization.description,
        },
      },
      "Organization created.",
    ),
  );
});
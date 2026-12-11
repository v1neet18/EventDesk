import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    logoUrl: { type: String, default: "" },
    description: { type: String, trim: true, default: "" },
  },
  { timestamps: true },
);

export default mongoose.model("Organization", organizationSchema);

import mongoose from "mongoose";

const eventSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
  },
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  mode: { type: String, enum: ["online", "offline"], required: true },
  location: { type: String, required: true, trim: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  organizerName: { type: String, required: true, trim: true },
  contactEmail: { type: String, required: true, trim: true, lowercase: true },
  status: { type: String, enum: ["draft"], default: "draft" },
}, { timestamps: true });

eventSchema.index({ organization: 1, createdAt: -1 });

export default mongoose.model("Event", eventSchema);

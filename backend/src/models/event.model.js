import mongoose from "mongoose";

const sectionSchema = new mongoose.Schema({
  key: String,
  type: String,
  heading: String,
  content: String,
}, { _id: false });

const landingSchema = new mongoose.Schema({
  heading: String,
  summary: String,
  highlights: String,
  bannerUrl: String,
  accentColor: String,
  backgroundColor: String,
  font: String,
  sections: [sectionSchema],
}, { _id: false });

const registrationFieldSchema = new mongoose.Schema({
  key: String,
  label: String,
  type: String,
  required: Boolean,
  options: [String],
}, { _id: false });

const ticketCategorySchema = new mongoose.Schema({
  key: String,
  name: String,
  quantity: Number,
}, { _id: false });

const ticketSettingsSchema = new mongoose.Schema({
  categories: [ticketCategorySchema],
  maxRegistrations: Number,
  opensAt: Date,
  closesAt: Date,
}, { _id: false });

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
  landing: landingSchema,
  ticketSettings: ticketSettingsSchema,
  registrationFields: { type: [registrationFieldSchema], default: undefined },
  landingBannerPublicId: String,
  slug: String,
  logoUrl: String,
  logoPublicId: String,
  registrationClosed: { type: Boolean, default: false },
  registrationVersion: { type: Number, default: 0 },
  status: { type: String, enum: ["draft", "published", "cancelled"], default: "draft" },
}, { timestamps: true });

eventSchema.index({ slug: 1 }, { unique: true, sparse: true });
eventSchema.index({ organization: 1, createdAt: -1 });

export default mongoose.model("Event", eventSchema);

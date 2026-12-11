import mongoose from "mongoose";

const answerSchema = new mongoose.Schema({
  key: String,
  label: String,
  type: String,
  value: mongoose.Schema.Types.Mixed,
}, { _id: false });

const registrationSchema = new mongoose.Schema({
  confirmationId: { type: String, required: true, unique: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  ticketKey: { type: String, required: true },
  ticketName: { type: String, required: true },
  answers: [answerSchema],
}, { timestamps: true });

registrationSchema.index({ event: 1, ticketKey: 1 });

export default mongoose.model("Registration", registrationSchema);

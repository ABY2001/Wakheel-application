import mongoose from "mongoose";

const newsSourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const newsFeedItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["courts", "politics", "gk", "regulatory", "tribunals", "exams_careers", "gazette"],
      required: true,
      index: true,
    },
    impactTag: {
      type: String,
      enum: [
        "Judgment",
        "Hearing",
        "Legislation",
        "Policy",
        "Election",
        "Constitutional",
        "Global Affairs",
        "Economy",
        "Science & Tech",
        "General Knowledge",
        "Tax & GST",
        "SEBI / RBI / MCA",
        "NCLT / IBC",
        "Arbitration",
        "Exam Alert",
        "Gazette / Notification",
      ],
      default: "Policy",
    },
    courtOrInstitution: { type: String, default: "Public Record", trim: true },
    statutesMentioned: { type: [String], default: [] },
    sources: { type: [newsSourceSchema], default: [] },
    publishedAt: { type: Date, default: Date.now, index: true },
    dedupeKey: { type: String, required: true, unique: true, index: true },
    agentTrace: {
      gatekeeperConfidence: { type: Number, default: 0.9 },
      gatekeeperReason: { type: String, default: "" },
      synthesizedBy: { type: String, default: "gemini-agent" },
    },
  },
  { timestamps: true }
);

export default mongoose.models.NewsFeedItem ||
  mongoose.model("NewsFeedItem", newsFeedItemSchema);

import { Schema, model, models } from "mongoose";

/**
 * One document per release that has been emailed to everyone, so the
 * automatic broadcast sends each version once, however many times it runs.
 * Test sends are never recorded.
 */
const ReleaseBroadcastSchema = new Schema(
  {
    version: { type: String, required: true, unique: true },
    title: { type: String, default: "" },
    recipients: { type: Number, default: 0 },
    sent: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    sentAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const ReleaseBroadcast = models.ReleaseBroadcast || model("ReleaseBroadcast", ReleaseBroadcastSchema);
export default ReleaseBroadcast;

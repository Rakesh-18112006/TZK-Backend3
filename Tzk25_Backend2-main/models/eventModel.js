import mongoose from "mongoose";
const EventSchema = new mongoose.Schema({
  name: { type: String, required: true },
  dep: { type: String, required: true },
  img: String,
  desc: String,
  structure: String,
  rules: { type: [String], default: [] },
  timeline: String,

  type: { type: String, enum: ["solo", "team"], default: "solo" },
  minTeamSize: { type: Number, default: 1 },
  maxTeamSize: { type: Number, default: 1 },

  contact_info: String,
  prizeMoney: String,
  maxSlots: { type: Number, default: 25 },

  status: { type: String, default: "open" },
  isDeleted: { type: Boolean, default: false }, // ✅ REQUIRED

  registerdStudents: [
    {
      userIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      teamName: { type: String, default: null },
      tzkIds: [{ type: String }],
      createdAt: { type: Date, default: Date.now },
    },
  ],
});

const Event = mongoose.models.Event || mongoose.model("Event", EventSchema);
export default Event;

import mongoose from "mongoose";

const HackathonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  img: String,
  description: String,
  drivelink: String,
  timeline: String,
  rules: { type: [String], default: [] },
  contact_info: String,
  teamSize: {
    min: { type: Number, default: 1 },
    max: { type: Number, default: 1 },
  },
  prizeMoney: String,
  maxSlots: { type: Number, default: 25 },
  status: { type: String, default: "open" },
  isDeleted: { type: Boolean, default: false },

  registerdStudents: [
    {
      userIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      teamName: { type: String, default: null },
      tzkIds: [{ type: String }],
      createdAt: { type: Date, default: Date.now },
    },
  ],
}, {
  timestamps: true,
});

const Hackathon = mongoose.models.Hackathon || mongoose.model("Hackathon", HackathonSchema);
export default Hackathon;


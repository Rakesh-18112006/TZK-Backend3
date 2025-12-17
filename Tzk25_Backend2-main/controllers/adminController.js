import Admin from "../models/adminModel.js";
import Event from "../models/eventModel.js";
import Registration from "../models/registrationModel.js";
import jwt from "jsonwebtoken";
import { generateAdminToken } from "../middlewares/generateAdminToken.js";


// =======================================================
// ✅ ADMIN AUTH SECTION
// =======================================================

export const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ success: false, message: "Username and password required" });
    }

    const admin = await Admin.findOne({ username });
    if (!admin) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const isPasswordValid = await admin.comparePassword(password);
    if (!isPasswordValid) return res.status(401).json({ success: false, message: "Invalid credentials" });

    // ✅ Generate token using your middleware helper
    const token = await generateAdminToken(admin);

    return res.status(200).json({
      success: true,
      message: "Admin login successful",
      data: {
        token,
        admin: {
          id: admin._id,
          username: admin.username,
          role: admin.role
        }
      }
    });
  } catch (error) {
    console.error("Admin login error:", error.message);
    return res.status(500).json({ success: false, message: "Error during admin login" });
  }
};

// ✅ Create Admin (Initial Setup)
export const createAdmin = async (req, res) => {
  try {
    const { username, password, role = "admin" } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required"
      });
    }

    const existingAdmin = await Admin.findOne({ username });

    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: "Admin with this username already exists"
      });
    }

    const newAdmin = new Admin({
      username,
      password,
      role
    });

    await newAdmin.save();

    const token = await generateAdminToken(newAdmin);

    return res.status(201).json({
      success: true,
      message: "Admin created successfully",
      token,
      admin: {
        id: newAdmin._id,
        username: newAdmin.username,
        role: newAdmin.role
      }
    });

  } catch (error) {
    console.error("Create admin error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Admin with this username already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Error creating admin",
      error: error.message
    });
  }
};


// ✅ Get Admin Profile
export const getAdminProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id).select("-password");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admin profile fetched successfully",
      data: { admin }
    });
  } catch (error) {
    console.error("Get admin profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching admin profile",
      error: error.message
    });
  }
};


// =======================================================
// ✅ ADMIN EVENT MANAGEMENT SECTION
// =======================================================

// ✅ Create Event
export const createEvent = async (req, res) => {
  try {
    const event = await Event.create(req.body);
    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: "Event creation failed", error: error.message });
  }
};


// ✅ Update Event
export const updateEvent = async (req, res) => {
  try {
    const updated = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Event update failed", error: error.message });
  }
};


// ✅ Soft Delete Event
export const deleteEvent = async (req, res) => {
  try {
    await Event.findByIdAndUpdate(req.params.id, {
      isDeleted: true
    });
    res.json({ message: "Event Deleted" });
  } catch (error) {
    res.status(500).json({ message: "Event delete failed", error: error.message });
  }
};


// ✅ Get Registered Teams for an Event
export const getRegisteredTeams = async (req, res) => {
  try {
    const teams = await Registration.find({ eventId: req.params.id })
      .populate("teamLeader", "firstName tzkid")
      .populate("members", "firstName tzkid");

    res.json(teams);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch registered teams", error: error.message });
  }
};


// ✅ Approve / Reject Team
export const updateTeamStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const updated = await Registration.findByIdAndUpdate(
      req.params.regId,
      { status },
      { new: true }
    );

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Team status update failed", error: error.message });
  }
};


// ✅ Leaderboard
export const getLeaderboard = async (req, res) => {
  try {
    const results = await Registration.find({
      eventId: req.params.id,
      status: "approved"
    })
      .sort({ score: -1 })
      .limit(10)
      .populate("teamLeader", "tzkid firstName");

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: "Leaderboard fetch failed", error: error.message });
  }
};

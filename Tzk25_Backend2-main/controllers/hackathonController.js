import NodeCache from "node-cache";
import Hackathon from "../models/hackathonModel.js";
import User from "../models/userModel.js";

/* =========================================================
   ✅ CACHE SETUP
========================================================= */

export const hackathonCache = new NodeCache({ stdTTL: 3600 });

export const fetchAndCacheHackathons = async () => {
  try {
    const hackathons = await Hackathon.find({ isDeleted: false });
    hackathonCache.set("hackathons", hackathons);
    console.log("✅ Hackathons cached successfully");
  } catch (error) {
    console.error("❌ Error caching hackathons:", error.message);
  }
};

/* =========================================================
   ✅ CREATE HACKATHON (Admin)
========================================================= */

export const createHackathon = async (req, res) => {
  try {
    const {
      title,
      img = "",
      description = "",
      drivelink = "",
      timeline = "",
      rules = [],
      contact_info = "",
      teamSize = { min: 1, max: 1 },
      prizeMoney = "",
      maxSlots = 25,
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Title is required",
      });
    }

    const exists = await Hackathon.findOne({ title, isDeleted: false });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Hackathon with this title already exists",
      });
    }

    const hackathon = await Hackathon.create({
      title,
      img,
      description,
      drivelink,
      timeline,
      rules,
      contact_info,
      teamSize,
      prizeMoney,
      maxSlots,
      status: "open",
      isDeleted: false,
    });

    // ✅ HARD CACHE REFRESH
    const freshHackathons = await Hackathon.find({ isDeleted: false });
    hackathonCache.set("hackathons", freshHackathons);

    return res.status(201).json({
      success: true,
      message: "Hackathon created successfully",
      hackathon,
    });
  } catch (error) {
    console.error("Create Hackathon Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create hackathon",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ GET ALL HACKATHONS (CACHE FIRST)
========================================================= */

export const getAllHackathons = async (req, res) => {
  try {
    const cached = hackathonCache.get("hackathons");

    if (cached) {
      return res.status(200).json({
        success: true,
        message: "Hackathons fetched from cache",
        data: { hackathons: cached },
      });
    }

    const hackathons = await Hackathon.find({ isDeleted: false });
    hackathonCache.set("hackathons", hackathons);

    return res.status(200).json({
      success: true,
      message: "Hackathons fetched from database",
      data: { hackathons },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hackathons",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ GET HACKATHON BY ID
========================================================= */

export const getHackathonById = async (req, res) => {
  try {
    const { id } = req.params;

    const hackathon = await Hackathon.findOne({ _id: id, isDeleted: false });
    if (!hackathon) {
      return res.status(404).json({
        success: false,
        message: "Hackathon not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Hackathon fetched successfully",
      data: { hackathon },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch hackathon",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ UPDATE HACKATHON (Admin)
========================================================= */

export const updateHackathon = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (updateData.title) {
      const conflict = await Hackathon.findOne({
        title: updateData.title,
        _id: { $ne: id },
        isDeleted: false,
      });

      if (conflict) {
        return res.status(400).json({
          success: false,
          message: "Another hackathon with this title already exists",
        });
      }
    }

    const hackathon = await Hackathon.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!hackathon) {
      return res.status(404).json({
        success: false,
        message: "Hackathon not found",
      });
    }

    // ✅ HARD CACHE REFRESH
    const freshHackathons = await Hackathon.find({ isDeleted: false });
    hackathonCache.set("hackathons", freshHackathons);

    return res.status(200).json({
      success: true,
      message: "Hackathon updated successfully",
      hackathon,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update hackathon",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ SOFT DELETE HACKATHON (Admin)
========================================================= */

export const deleteHackathon = async (req, res) => {
  try {
    const { id } = req.params;

    const hackathon = await Hackathon.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );

    if (!hackathon) {
      return res.status(404).json({
        success: false,
        message: "Hackathon not found",
      });
    }

    // ✅ HARD CACHE REFRESH
    const freshHackathons = await Hackathon.find({ isDeleted: false });
    hackathonCache.set("hackathons", freshHackathons);

    return res.status(200).json({
      success: true,
      message: "Hackathon deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete hackathon",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ HACKATHON REGISTRATION
========================================================= */

export const hackathonRegistration = async (req, res) => {
  const hackathonId = req.params.id;
  let { tzkIds, teamName } = req.body;

  try {
    if (!tzkIds || !Array.isArray(tzkIds) || tzkIds.length === 0) {
      return res.status(400).json({ message: "tzkIds are required" });
    }

    tzkIds = tzkIds.map((id) => String(id).trim().toLowerCase());

    const existingUsers = await User.find({ tzkid: { $in: tzkIds } });
    if (existingUsers.length !== tzkIds.length) {
      return res.status(404).json({ message: "Invalid Teckzite Ids" });
    }
    const userIds = existingUsers.map((u) => u._id);

    const hackathon = await Hackathon.findById(hackathonId);
    if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });

    // Validate team size
    if (!teamName || teamName.trim() === "") {
      return res.status(400).json({ message: "Team name is required" });
    }

    if (
      userIds.length < hackathon.teamSize.min ||
      userIds.length > hackathon.teamSize.max
    ) {
      return res.status(400).json({
        message: `Team size must be between ${hackathon.teamSize.min} and ${hackathon.teamSize.max}`,
      });
    }

    const alreadyRegistered = await User.find({
      _id: { $in: userIds },
      regHackathons: hackathonId,
    });
    if (alreadyRegistered.length > 0) {
      return res.status(400).json({ message: "One or more users are already registered" });
    }

    // Register users
    hackathon.registerdStudents.push({
      userIds,
      teamName,
      tzkIds,
    });
    await hackathon.save();

    await User.updateMany(
      { _id: { $in: userIds } },
      { $push: { regHackathons: hackathonId } }
    );

    return res.status(200).json({ message: "Registered successfully", hackathon });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};


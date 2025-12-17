import NodeCache from "node-cache";
import Event from "../models/eventModel.js";
import User from "../models/userModel.js";
/* =========================================================
   ✅ CACHE SETUP
========================================================= */

export const eventCache = new NodeCache({ stdTTL: 3600 });

export const fetchAndCacheEvents = async () => {
  try {
    const events = await Event.find({ isDeleted: false });
    eventCache.set("events", events);
    console.log("✅ Events cached successfully");
  } catch (error) {
    console.error("❌ Error caching events:", error.message);
  }
};

/* =========================================================
   ✅ CREATE EVENT (Admin)
========================================================= */

export const createEvent = async (req, res) => {
  try {
    const {
      name,
      dep,
      img = "",
      desc = "",
      structure = "",
      timeline = "",
      rules = [],
      prizeMoney = 0,
      minTeamSize = 1,
      maxTeamSize = 1,
      contact_info = "",
      maxSlots = 25,
      paymentRequired = false,
      type = "solo",
    } = req.body;

    if (!name || !dep) {
      return res.status(400).json({
        success: false,
        message: "Name and department are required",
      });
    }

    const exists = await Event.findOne({ name, isDeleted: false });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Event already exists",
      });
    }

    const event = await Event.create({
      name,
      dep,
      img,
      desc,
      structure,
      timeline,
      rules,
      prizeMoney,
      minTeamSize,
      maxTeamSize,
      contact_info,
      maxSlots,
      paymentRequired,
      type,
      status: "open",
      isDeleted: false,
    });

    // ✅ HARD CACHE REFRESH
    const freshEvents = await Event.find({ isDeleted: false });
    eventCache.set("events", freshEvents);

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    console.error("Create Event Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create event",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ GET ALL EVENTS (CACHE FIRST)
========================================================= */

export const getAllEvents = async (req, res) => {
  try {
    const cached = eventCache.get("events");

    if (cached) {
      return res.status(200).json({
        success: true,
        message: "Events fetched from cache",
        data: { events: cached },
      });
    }

    const events = await Event.find({ isDeleted: false });
    eventCache.set("events", events);

    return res.status(200).json({
      success: true,
      message: "Events fetched from database",
      data: { events },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch events",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ GET EVENT BY ID
========================================================= */

export const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await Event.findOne({ _id: id, isDeleted: false });
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event fetched successfully",
      data: { event },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch event",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ UPDATE EVENT (Admin)
========================================================= */

export const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (updateData.name) {
      const conflict = await Event.findOne({
        name: updateData.name,
        _id: { $ne: id },
        isDeleted: false,
      });

      if (conflict) {
        return res.status(400).json({
          success: false,
          message: "Another event with this name already exists",
        });
      }
    }

    const event = await Event.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // ✅ HARD CACHE REFRESH
    const freshEvents = await Event.find({ isDeleted: false });
    eventCache.set("events", freshEvents);

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update event",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ SOFT DELETE EVENT (Admin)
========================================================= */

export const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await Event.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // ✅ HARD CACHE REFRESH
    const freshEvents = await Event.find({ isDeleted: false });
    eventCache.set("events", freshEvents);

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete event",
      error: error.message,
    });
  }
};

/* =========================================================
   ✅ TEAM SAFE EVENT REGISTRATION (PRODUCTION GRADE)
========================================================= */

export const eventRegistration = async (req, res) => {
  const eventId = req.params.id;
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

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });

    // ✅ DEPARTMENT VALIDATION
    // Check if event is restricted to specific department or open to all
    const isOpenToAll =
      event.dep.toLowerCase() === "open to all" ||
      event.dep.toLowerCase() === "all";

    if (!isOpenToAll) {
      // Event is restricted to specific department
      // All users must be from the same department as the event
      const invalidUsers = existingUsers.filter(
        (user) => user.branch?.toLowerCase() !== event.dep.toLowerCase()
      );

      if (invalidUsers.length > 0) {
        const invalidTzkIds = invalidUsers.map((u) => u.tzkid).join(", ");
        return res.status(403).json({
          message: `Department restriction: This event is only for ${event.dep} students. Users ${invalidTzkIds} are not from this department.`,
        });
      }
    }
    // If event is "OPEN TO ALL", no department restriction - any student can register

    // Validate team size
    if (event.type === "team") {
      if (!teamName || teamName.trim() === "") {
        return res
          .status(400)
          .json({ message: "Team name is required for team events" });
      }
      if (
        userIds.length < event.minTeamSize ||
        userIds.length > event.maxTeamSize
      ) {
        return res.status(400).json({
          message: `Team size must be between ${event.minTeamSize} and ${event.maxTeamSize}`,
        });
      }
    } else if (userIds.length > 1) {
      return res
        .status(400)
        .json({ message: "Solo events can only have one participant" });
    }

    const alreadyRegistered = await User.find({
      _id: { $in: userIds },
      regEvents: eventId,
    });
    if (alreadyRegistered.length > 0) {
      return res
        .status(400)
        .json({ message: "One or more users are already registered" });
    }

    // Register users
    event.registerdStudents.push({
      userIds,
      teamName: event.type === "team" ? teamName : null,
      tzkIds,
    });
    await event.save();

    await User.updateMany(
      { _id: { $in: userIds } },
      { $push: { regEvents: eventId } }
    );

    return res.status(200).json({ message: "Registered successfully", event });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
};

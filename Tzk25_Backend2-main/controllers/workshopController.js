import Workshop from "../models/Workshop.js";
import User from "../models/userModel.js";
import mongoose from "mongoose";
/* ================================
   GET ALL WORKSHOPS
   ================================ */
export const getAllWorkshops = async (req, res) => {
  try {
    const { dep, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.max(parseInt(limit), 1);
    const skip = (pageNum - 1) * limitNum;

    const filter = dep ? { dep } : {};
    const workshops = await Workshop.find(filter)
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 });

    const total = await Workshop.countDocuments(filter);

    return res.status(200).json({
      success: true,
      message: "Workshops fetched successfully",
      data: {
        workshops,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(total / limitNum),
          totalWorkshops: total,
          hasNext: skip + workshops.length < total,
          hasPrev: pageNum > 1,
        },
      },
    });
  } catch (error) {
    console.error("Get workshops error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching workshops",
      error: error.message,
    });
  }
};

/* ================================
   GET SINGLE WORKSHOP
   ================================ */
export const getWorkshopById = async (req, res) => {
  try {
    const workshop = await Workshop.findById(req.params.id);
    if (!workshop)
      return res
        .status(404)
        .json({ success: false, message: "Workshop not found" });

    return res.status(200).json({
      success: true,
      message: "Workshop fetched successfully",
      data: { workshop },
    });
  } catch (error) {
    console.error("Get workshop error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching workshop",
      error: error.message,
    });
  }
};

/* ================================
   CREATE WORKSHOP (ADMIN)
   ================================ */
export const createWorkshop = async (req, res) => {
  try {
    const {
      name,
      dep,
      about,
      workshopImg,
      structure,
      contact,
      entryFee,
      instructorName,
      instructorSpecifications,
      instructorImage,
    } = req.body;

    if (!name || !dep)
      return res.status(400).json({
        success: false,
        message: "Workshop name and department are required",
      });

    const existingWorkshop = await Workshop.findOne({ name });
    if (existingWorkshop)
      return res.status(400).json({
        success: false,
        message: "Workshop with this name already exists",
      });

    const newWorkshop = await Workshop.create({
      name,
      dep,
      about,
      workshopImg,
      structure,
      contact,
      entryFee,
      instructorName,
      instructorSpecifications,
      instructorImage,
    });

    return res.status(201).json({
      success: true,
      message: "Workshop created successfully",
      data: { workshop: newWorkshop },
    });
  } catch (error) {
    console.error("Create workshop error:", error);
    return res.status(500).json({
      success: false,
      message: "Error creating workshop",
      error: error.message,
    });
  }
};

/* ================================
   UPDATE WORKSHOP (ADMIN)
   ================================ */
export const updateWorkshop = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (updateData.name) {
      const exists = await Workshop.findOne({
        name: updateData.name,
        _id: { $ne: id },
      });
      if (exists)
        return res.status(400).json({
          success: false,
          message: "Workshop with this name already exists",
        });
    }

    const workshop = await Workshop.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!workshop)
      return res
        .status(404)
        .json({ success: false, message: "Workshop not found" });

    return res.status(200).json({
      success: true,
      message: "Workshop updated successfully",
      data: { workshop },
    });
  } catch (error) {
    console.error("Update workshop error:", error);
    return res.status(500).json({
      success: false,
      message: "Error updating workshop",
      error: error.message,
    });
  }
};

/* ================================
   DELETE WORKSHOP (ADMIN)
   ================================ */
export const deleteWorkshop = async (req, res) => {
  try {
    const workshop = await Workshop.findByIdAndDelete(req.params.id);
    if (!workshop)
      return res
        .status(404)
        .json({ success: false, message: "Workshop not found" });

    return res.status(200).json({
      success: true,
      message: "Workshop deleted successfully",
      data: { workshop },
    });
  } catch (error) {
    console.error("Delete workshop error:", error);
    return res.status(500).json({
      success: false,
      message: "Error deleting workshop",
      error: error.message,
    });
  }
};

/* ================================
   REGISTER FOR WORKSHOP (USER)
   ================================ */

export const registerForWorkshop = async (req, res) => {
  try {
    console.log("\n========== WORKSHOP REGISTRATION START ==========");
    const workshopId = req.params.id;
    console.log("Workshop ID:", workshopId);

    // ✅ SAFELY read userId from JWT (id OR _id both supported)
    const userId = req.user?._id || req.user?.id;
    console.log("User ID from JWT:", userId);
    console.log("Full JWT user object:", JSON.stringify(req.user, null, 2));

    const { fullname, email, phoneNumber, idNumber, college } = req.body;
    console.log("Request body received:", {
      fullname,
      email,
      phoneNumber,
      idNumber,
      college,
    });

    // ✅ Validate request body
    if (!fullname || !email || !phoneNumber || !idNumber || !college) {
      console.log("❌ Missing required fields");
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // ✅ Validate auth
    if (!userId) {
      console.log("❌ User ID not found in token");
      return res.status(401).json({
        success: false,
        message: "User ID not found in token",
      });
    }

    // ✅ Fetch workshop
    const workshop = await Workshop.findById(workshopId);
    console.log("Workshop found:", workshop?._id, workshop?.name);
    if (!workshop) {
      console.log("❌ Workshop not found");
      return res.status(404).json({
        success: false,
        message: "Workshop not found",
      });
    }

    // ✅ Fetch user
    const user = await User.findById(userId);
    console.log("User found:", user?._id, user?.email);
    if (!user) {
      console.log("❌ User not found");
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // ✅ Prevent duplicate registration
    console.log("Checking for duplicate registration...");
    console.log("Current regStudents count:", workshop.regStudents.length);
    const alreadyRegistered = workshop.regStudents.some((s) => {
      console.log("  Checking student:", {
        sUserId: s.userId,
        currentUserId: userId,
      });
      return s.userId && s.userId.toString() === userId.toString();
    });

    if (alreadyRegistered) {
      console.log("❌ Already registered");
      return res.status(400).json({
        success: false,
        message: "Already registered for this workshop",
      });
    }

    // ✅ Create proper student object with ObjectId
    console.log("Creating new student object...");
    const newStudent = {
      userId: new mongoose.Types.ObjectId(userId),
      email,
      name: fullname,
      phoneNumber,
      idNumber,
      college,
    };
    console.log("New student object:", newStudent);

    // ✅ Push into workshop
    console.log(
      "Before push - regStudents count:",
      workshop.regStudents.length
    );
    workshop.regStudents.push(newStudent);
    console.log("After push - regStudents count:", workshop.regStudents.length);
    console.log(
      "Latest student in array:",
      workshop.regStudents[workshop.regStudents.length - 1]
    );

    // ✅ Push workshop into user
    console.log("Adding workshop to user regWorkshops...");
    user.regWorkshops.push(workshopId);
    console.log("User regWorkshops count:", user.regWorkshops.length);

    // ✅ Clean up any invalid entries (undefined userId) before saving
    console.log("Cleaning up invalid entries...");
    const validStudents = workshop.regStudents.filter(
      (s) => s.userId !== undefined && s.userId !== null
    );
    console.log(
      `Filtered from ${workshop.regStudents.length} to ${validStudents.length} students`
    );
    workshop.regStudents = validStudents;

    // ✅ Save both
    console.log("Saving workshop...");
    await workshop.save();
    console.log("✅ Workshop saved successfully");

    console.log("Saving user...");
    await user.save();
    console.log("✅ User saved successfully");

    console.log("========== WORKSHOP REGISTRATION SUCCESS ==========\n");

    return res.status(201).json({
      success: true,
      message: "Successfully registered for workshop",
      workshop: workshop.name,
    });
  } catch (error) {
    console.error("❌ WORKSHOP REGISTRATION ERROR:", error);
    console.error("Error stack:", error.stack);
    return res.status(500).json({
      success: false,
      message: "Error registering for workshop",
      error: error.message,
    });
  }
};

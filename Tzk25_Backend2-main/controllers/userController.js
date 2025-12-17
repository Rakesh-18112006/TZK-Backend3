

// userController.js
import User from "../models/userModel.js";

import Event from "../models/eventModel.js";
import Workshop from "../models/Workshop.js"; 
import bcrypt from "bcrypt";
import instance from "../config/razorpay.js"; // your razorpay instance
import crypto from "crypto";
import SignUser from "../models/signUserModel.js";
import nodemailer from "nodemailer";
import QRCode from "qrcode";
import NodeCache from "node-cache";
import { updateUserCredits } from "../helpers/credits.helpers.js";
import { colleges } from "../constants/index.js";
import {generateUserToken} from "../middlewares/generateUserToken.js";
import { generateAdminToken } from "../middlewares/generateAdminToken.js";

const userCache = new NodeCache({ stdTTL: 3600 });

/* ----------------------------------------
   Helper: sendemail (simple, env-driven)
   ---------------------------------------- */
const sendemail = async (user) => {
  try {
    const transporter = nodemailer.createTransport({
      service: process.env.MAIL_SERVICE || "gmail",
      auth: {
        user: process.env.MAIL_ID,
        pass: process.env.MAIL_PASS,
      },
      tls: { rejectUnauthorized: false },
    });

    const mailOptions = {
      from: process.env.MAIL_ID,
      to: user.email,
      subject: "Teckzite Registration Successful",
      html: `
      <!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Profile Design</title>
    <style>
     body {
    margin: 0;
    font-family: Arial, sans-serif;
    background-color: #000;
    color: #00ffee;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
}

.profile-container {
    width: 350px;
    background: linear-gradient(145deg, #002233, #001122);
    border-radius: 15px;
    box-shadow: 0 5px 15px rgba(0, 255, 255, 0.3);
    overflow-y: auto; /* Enable scrolling */
    max-height: 90vh;
    padding: 20px;
    text-align: center;
    color: #00ffee;
    position: relative;
}

.profile-container::-webkit-scrollbar {
    width: 0; 
    height: 0;
}

.profile-container {
    scrollbar-width: none; 
}

.profile-container {
    -ms-overflow-style: none; 
}


.profile-header {
    position: relative;
    margin-bottom: 20px;
}

.profile-header::before {
    content: "";
    position: absolute;
    top: -20px;
    left: 50%;
    transform: translateX(-50%);
    width: 120%;
    height: 100px;
    background: linear-gradient(145deg, #00ffee, #004466);
    clip-path: polygon(100% 0, 100% 20%, 100% 84%, 86% 100%, 0 100%, 0 14%, 14% 0);
    z-index: -1;
}

.profile-header h1 {
    margin: 0;
    font-size: 20px;
    text-transform: uppercase;
    letter-spacing: 2px;
}

.profile-avatar {
    width: 80px;
    height: 80px;
    margin: 0 auto 10px;
    border-radius: 50%;
    background: linear-gradient(145deg, #00ffee, #004466);
    display: flex;
    justify-content: center;
    align-items: center;
}

.profile-avatar img {
    width: 60px;
    height: 60px;
    border-radius: 50%;
}

.teckid {
    display: inline-block;
    padding: 10px 20px;
    margin: 10px auto;
    font-size: 16px;
    font-weight: bold;
    text-transform: uppercase;
    color: #fff;
    background: linear-gradient(145deg, #00ffee, #004466);
    border-radius: 10px;
    box-shadow: 0 3px 10px rgba(0, 255, 255, 0.3);
    cursor: pointer;
}

.profile-details {
    background: linear-gradient(145deg, #002233, #001122);
    border: 1px solid #00ffee;
    border-radius: 10px;
    padding: 15px;
    text-align: left;
    font-size: 14px;
    line-height: 1.8;
    margin: 10px 0;
}

.profile-details span {
    font-weight: bold;
    color: #00ffee;
}

.logout-button {
    display: inline-block;
    padding: 10px 20px;
    font-size: 16px;
    font-weight: bold;
    text-transform: uppercase;
    color: #000;
    background: #00ffee;
    border: none;
    border-radius: 10px;
    cursor: pointer;
}

     
    </style>
</head>
<body>
    <div class="profile-container">
        <div class="profile-header">
            <div class="profile-avatar">
                <img src="https://api.spicezgold.com/download/file_1737715321555_robo.png" alt="Avatar">
            </div>
            <h3>Teckzite Registration Successful</h3>
        </div>
        <div class="teckid">
            <span>TZID: ${user.tzkid}</span>
        </div>
        <div class="profile-details">
            <p>Email: ${user.email}</p>
            <p>First Name: ${user.firstName}</p>
            <p>Last Name:${user.lastName}</p>
            <p>College: ${user.college}</p>
            <p>Phone Number: ${user.phno}</p>
            <p>Year: ${user.year}</p>
            <p>Branch: ${user.branch}</p>
            <p>College ID: ${user.collegeId}</p>
            <p>Gender: ${user.gender}</p>
            <p>Amount Paid: ${user.amountPaid}</p>
            <p>Location: ${user.state}, ${user.district}, ${user.city}</p>
            <p>Payment Mode: ${user.mode}</p>
            <img src="cid:qrimae" alt='qrimage' style="width: 100px; height: 100px;" />
          </div>
      
       
    </div>
</body>
</html>
      `,
    };

    await transporter.sendMail(mailOptions);
  } catch (err) {
    console.error("sendemail error:", err.message);
  }
};

/* ================================
   EDIT USER (admin route)
   Supports both adminTokenCheck (req.admin) and verifyUserToken (req.user)
   ================================ */
export const editUser = async (req, res) => {
  try {
    // Check if admin is making the request (from adminTokenCheck middleware)
    const isAdmin = req.admin?.id;
    // Check if user is making the request (from verifyUserToken middleware)
    const userId = req.user?.id;
    
    // Must be either admin or authenticated user
    if (!isAdmin && !userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    // Get target ID from params (for admin) or use requester's ID (for self-edit)
    const targetId = req.params.id || userId;
    
    if (!targetId) {
      return res.status(400).json({ success: false, message: "User ID required" });
    }

    const updates = { ...req.body };

    // If email changed, update sub (hash)
    if (updates.email) {
      updates.sub = await bcrypt.hash(updates.email, 12);
    }

    const user = await User.findByIdAndUpdate(targetId, updates, { new: true, runValidators: true });

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    userCache.del("users");
    return res.status(200).json({ success: true, user, message: "User updated successfully" });
  } catch (error) {
    console.error("editUser error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   REGISTER USER (offline/manual registration)
   Returns token for future use
   ================================ */

export const registerUser = async (req, res) => {
  try {
    let {
      email,
      firstName,
      lastName,
      college,
      phno,
      year,
      branch,
      collegeId,
      gender,
      img,
      state,
      district,
      idUpload,
      city,
      mode,
      referredBy,
      razorpay_order_id,
      amountPaid
    } = req.body;

    if (!email) return res.status(400).json({ success: false, message: "Email required" });

    // ============================
    // ✅ RGUKT EMAIL AUTO COLLEGE DETECTION
    // ============================
    const domainPattern = /^(r|n|s|rs|o|ro)[0-9]{6}@rgukt(n|rkv|ong|sklm)\.ac\.in$/i;
    
    if (domainPattern.test(email)) {
      const prefix = email[0].toLowerCase();

      if (prefix === "n") college = "RGUKT - NUZVID";
      else if (prefix === "s") college = "RGUKT - SRIKAKULAM";
      else if (prefix === "r") college = "RGUKT - RKVALLEY";
      else if (prefix === "o") college = "RGUKT - ONGOLE";
    }

    if (!college) {
      return res.status(400).json({
        success: false,
        message: "College name is required (auto-filled for RGUKT students)"
      });
    }

    // ============================
    // ✅ DUPLICATE USER CHECK
    // ============================
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }

    // ============================
    // ✅ PAYMENT VERIFICATION LOGIC
    // ============================
    if (!mode) return res.status(400).json({ success: false, message: "Mode required" });

    if (mode !== "offline_mode" && !razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Payment info required for online mode"
      });
    }

    // ============================
    // ✅ SUB GENERATION
    // ============================
    const sub = await bcrypt.hash(email, 12);

    // ============================
    // ✅ USER CREATION
    // ============================
    const user = await User.create({
      email,
      firstName,
      lastName,
      college,
      phno,
      year,
      branch,
      collegeId,
      gender,
      img,
      state,
      district,
      idUpload,
      sub,
      city,
      referredBy,
      mode,
      amountPaid: amountPaid || 0,
      razorpay_order_id: razorpay_order_id || undefined
    });

    // ============================
    // ✅ TOKEN GENERATION
    // ============================
    const token = await generateUserToken(user);

    // ============================
    // ✅ QR GENERATION (FAIL SAFE)
    // ============================
    try {
      const qrUrl = `https://teckzite.org/user/user-info/${user._id}`;
      user.qrimage = await QRCode.toDataURL(qrUrl);
      await user.save();
    } catch (qrErr) {
      console.warn("QR gen failed:", qrErr.message);
    }

    // ============================
    // ✅ EMAIL ASYNC
    // ============================
    sendemail(user).catch(e => console.warn("sendemail failed:", e.message));

    // ============================
    // ✅ CACHE CLEAR
    // ============================
    userCache.del("users");

    return res.status(201).json({
      success: true,
      user,
      token,
      message: "Registration Successful"
    });

  } catch (error) {
    console.error("registerUser error:", error.message);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Duplicate key error",
        error: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};


/* ================================
   FETCH ALL USERS (admin) with pagination
   ================================ */
export const fetchUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.max(parseInt(limit), 1);
    const skip = (pageNum - 1) * limitNum;

    // Filter out team members
    const filter = { isTeamMember: { $ne: true } };

    // Get total count (excluding team members)
    const total = await User.countDocuments(filter);

    // Fetch paginated users (excluding team members)
    const users = await User.find(filter, "-sub -idUpload -refreals -regEvents -regWorkshop -regHackathons")
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      users,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalUsers: total,
        hasNext: skip + users.length < total,
        hasPrev: pageNum > 1,
        limit: limitNum,
      },
    });
  } catch (error) {
    console.error("fetchUsers error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   FETCH USER BY TZKID or _id (admin or public depending)
   Use params.id to pass tzkid or mongo id depending on route design
   ================================ */
export const fetchUserById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ success: false, message: "ID required" });

    // try by tzkid first then by mongo id
    let user = await User.findOne({ tzkid: id }).select("-sub");
    if (!user) user = await User.findById(id).select("-sub");

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("fetchUserById error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   FETCH SELF (user)
   req.user.id required
   ================================ */
export const fetchUser = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const user = await User.findById(userId)
      .populate({ path: "regEvents", select: "img name _id" })
      .populate({ path: "regWorkshops", select: "workshopImg name _id" });

    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("fetchUser error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   CREATE RAZORPAY ORDER
   body: { email, amount?, college? }
   Amount rules: domainPattern or colleges list
   ================================ */
export const createOrder = async (req, res) => {
  try {
    const { email, amount, college } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email required" });

    const domainPattern = /^(r|n|s|rs|o|ro)[0-9]{6}@rgukt(n|rkv|ong|sklm)\.ac\.in$/i;

    let ramount;
    if (typeof amount === "number" && amount > 0) {
      ramount = amount;
    } else {
      if (domainPattern.test(email)) {
        ramount = Number(process.env.FEE_RGUKT || 100);
      } else {
        ramount = colleges.includes(college) ? Number(process.env.FEE_RGUKT || 100) : Number(process.env.FEE_OUTSIDERS || 200);
      }
    }

    const order = await instance.orders.create({ amount: ramount * 100, currency: "INR" });

    return res.status(200).json({ success: true, order, amount: ramount });
  } catch (error) {
    console.error("createOrder error:", error.message);
    return res.status(500).json({ success: false, message: "Error creating order", error: error.message });
  }
};

/* ================================
   PAYMENT VERIFICATION + CREATE USER (server + secure)
   Expects:
     razorpay_order_id, razorpay_payment_id, razorpay_signature, userData, amount
   Returns token + user
   ================================ */
export const paymentVerification = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userData, amount } = req.body;
    if (!userData || !userData.email) return res.status(400).json({ success: false, message: "userData required" });

    // signature check
    const hmac = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generated_signature = hmac.digest("hex");

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Signature mismatch" });
    }

    // prevent reuse
    const alreadyUser = await User.findOne({ razorpay_payment_id });
    if (alreadyUser) return res.status(400).json({ success: false, message: "Payment already used" });

    // duplicate email/sub prevention
    const duplicate = await User.findOne({ $or: [{ email: userData.email }, { sub: userData.sub }] });
    if (duplicate) return res.status(400).json({ success: false, message: "User already exists" });

    const sub = await bcrypt.hash(userData.email, 12);

    const userPayload = {
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      college: userData.college || null,
      phno: userData.phno,
      year: userData.year,
      branch: userData.branch,
      collegeId: userData.collegeId,
      gender: userData.gender,
      amountPaid: amount || userData.amountPaid || 0,
      img: userData.img,
      razorpay_order_id,
      razorpay_payment_id,
      state: userData.state,
      district: userData.district,
      idUpload: userData.idUpload,
      sub,
      city: userData.city,
      referredBy: userData.referredBy,
      mode: userData.mode || "online",
    };

    const user = await User.create(userPayload);

    // QR generation (optional)
    try {
      const qrUrl = `https://teckzite.org/user/user-info/${user._id}`;
      user.qrimage = await QRCode.toDataURL(qrUrl);
      await user.save();
    } catch (qrErr) {
      console.warn("QR gen failed:", qrErr.message);
    }

    // remove SignUser entry if exists
    await SignUser.findOneAndDelete({ email: userData.email }).catch(() => {});

    // referral credit add (best-effort)
    if (userData.referredBy) {
      try {
        await updateUserCredits(userData.referredBy, 50);
      } catch (creditErr) {
        console.warn("Referral credit failed:", creditErr.message);
      }
    }

    // send email async
    sendemail(user).catch(() => {});

    // generate token
    const token = await generateUserToken(user);

    userCache.del("users");
    return res.status(201).json({ success: true, user, token, message: "Registration Successful" });
  } catch (error) {
    console.error("paymentVerification error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   Send email list and signusers
   ================================ */
export const getAllSignUsers = async (req, res) => {
  try {
    const signusers = await SignUser.find();
    return res.status(200).json({ success: true, signusers });
  } catch (error) {
    console.error("getAllSignUsers error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   Top referrals leaderboard
   ================================ */
export const getTopReferrals = async (req, res) => {
  try {
    const users = await User.find({}, "email firstName tzkid refreals").lean();
    users.sort((a, b) => (b.refreals?.length || 0) - (a.refreals?.length || 0));
    const top = users.slice(0, 10).map(u => ({ email: u.email, firstName: u.firstName, tzkid: u.tzkid, referralsCount: u.refreals?.length || 0 }));
    return res.status(200).json({ success: true, leaderboard: top });
  } catch (error) {
    console.error("getTopReferrals error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   Delete user (admin)
   ================================ */
export const deleteUser = async (req, res) => {
  try {
    const id = req.params.id;
    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    userCache.del("users");
    return res.status(200).json({ success: true, message: "User deleted", user });
  } catch (error) {
    console.error("deleteUser error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   userDeatilsonScan (scan endpoint returns user by _id)
   ================================ */
export const userDeatilsonScan = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) return res.status(400).json({ success: false, message: "userId required" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("userDeatilsonScan error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   Add credits (admin-only)
   body: { tzkid, creditCount } (keeps old API shape)
   ================================ */
export const addCredits = async (req, res) => {
  try {
    const { tzkid, creditCount } = req.body;
    if (!tzkid || typeof creditCount !== "number" || creditCount <= 0) {
      return res.status(400).json({ success: false, message: "Invalid input" });
    }

    const user = await User.findOneAndUpdate({ tzkid }, { $inc: { credits: creditCount } }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    userCache.del("users");
    return res.status(200).json({ success: true, message: "Credits added", user });
  } catch (error) {
    console.error("addCredits error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   Toggle soft-delete flag for current user
   ================================ */
export const toggleIsDeletedAccount = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    user.isDeleted = !user.isDeleted;
    await user.save();

    return res.status(200).json({ success: true, message: `Account ${user.isDeleted ? "deleted" : "restored"}`, isDeleted: user.isDeleted });
  } catch (error) {
    console.error("toggleIsDeletedAccount error:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

/* ================================
   GET USER REGISTERED EVENTS / WORKSHOPS / HACKATHONS
   (returns populated arrays)
   ================================ */
  


export const getMyEvents = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });

    const events = await Event.find({
      "registerdStudents.userIds": userId
    }).lean();

    const userEvents = events.map(event => {
      const entry = event.registerdStudents.find(rs =>
        Array.isArray(rs.userIds) ? rs.userIds.includes(userId) : rs.userIds === userId
      );

      return {
        _id: event._id,
        name: event.name,
        teamName: entry?.teamName || null,
        teamSize: entry?.userIds?.length || 1,
        status: event.status,
      };
    });

    return res.status(200).json({
      success: true,
      total: userEvents.length,
      events: userEvents
    });

  } catch (error) {
    console.error("getMyEvents error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};


export const getMyWorkshops = async (req, res) => {
  try {
    const userEmail = req.user?.email;

    if (!userEmail) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const workshops = await Workshop.find({
      "regStudents.email": userEmail
    });

    return res.status(200).json({
      success: true,
      total: workshops.length,
      workshops
    });

  } catch (error) {
    console.error("getMyWorkshops error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message
    });
  }
};

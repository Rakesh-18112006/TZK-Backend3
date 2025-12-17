import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export const verifyUserToken = async (req, res, next) => {
  try {
    // Check for token in Authorization header (Bearer token)
    let token = null;
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
    
    // Also check for token in cookies (for OAuth flow)
    if (!token && req.cookies) {
      token = req.cookies.authToken || req.cookies.authTokenClient;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Access denied. No token provided." });
    }

    // ✅ Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: err.name === "TokenExpiredError" ? "Token expired" : "Invalid token"
      });
    }

    // ✅ Only user role allowed
    if (decoded.role !== "user") {
      return res.status(403).json({ success: false, message: "User access only" });
    }

    // ✅ Ensure user exists
    const user = await User.findById(decoded.id).lean();
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }

    // ✅ Attach user to request
    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: "user",
    };

    next();

  } catch (error) {
    console.error("verifyUserToken error:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

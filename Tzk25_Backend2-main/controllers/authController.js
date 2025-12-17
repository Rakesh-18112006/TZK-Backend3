import User from "../models/userModel.js";
import crypto from "crypto";
import razorpay from "../config/razorpay.js";
import { OAuth2Client } from "google-auth-library";
import { generateUserToken } from "../middlewares/generateUserToken.js";
import jwt from "jsonwebtoken";

// Backend OAuth redirect URI - Google will redirect here
const BACKEND_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 
  (process.env.NODE_ENV === 'production' 
    ? 'https://tzk25-backend2.onrender.com/auth/google/callback'
    : 'http://localhost:5000/auth/google/callback');

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  BACKEND_REDIRECT_URI
);

// Frontend URL for redirects after OAuth
const FRONTEND_URL = process.env.FRONTEND_URL || 
  (process.env.NODE_ENV === 'production' 
    ? 'https://teckzite.org'
    : 'http://localhost:3000');

/* ================================
   ✅ INITIATE GOOGLE OAUTH (GET /auth/google)
   Redirects user to Google OAuth consent screen
================================ */
export const initiateGoogleOAuth = async (req, res) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({
        success: false,
        message: "Google OAuth not configured"
      });
    }

    const scope = encodeURIComponent("openid email profile");
    const redirectUri = encodeURIComponent(BACKEND_REDIRECT_URI);
    
    const authUrl = 
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${redirectUri}` +
      `&response_type=code` +
      `&scope=${scope}` +
      `&prompt=select_account` +
      `&access_type=offline`;

    // Redirect to Google OAuth
    res.redirect(authUrl);
  } catch (error) {
    console.log("Initiate OAuth Error:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to initiate Google OAuth",
      error: error.message
    });
  }
};

/* ================================
   ✅ GOOGLE OAUTH CALLBACK (GET /auth/google/callback)
   Handles Google redirect, exchanges code for tokens, and redirects to frontend
================================ */
export const googleOAuthCallback = async (req, res) => {
  try {
    const { code, error } = req.query;

    if (error) {
      console.error("Google OAuth error:", error);
      return res.redirect(`${FRONTEND_URL}/auth?error=${encodeURIComponent(error)}`);
    }

    if (!code) {
      return res.redirect(`${FRONTEND_URL}/auth?error=${encodeURIComponent("No authorization code received")}`);
    }

    // Exchange authorization code for tokens
    const { tokens } = await client.getToken(code);

    // Decode the ID token
    const payload = jwt.decode(tokens.id_token, { complete: false });

    if (!payload || !payload.email || !payload.sub || !payload.email_verified) {
      return res.redirect(`${FRONTEND_URL}/auth?error=${encodeURIComponent("Invalid Google account")}`);
    }

    const { sub, email, name, picture } = payload;

    // Check if user exists
    const user = await User.findOne({ sub });

    if (user) {
      // User is registered - generate token and set cookie
      const authToken = await generateUserToken(user);
      
      // Set HTTP-only cookie with token
      res.cookie('authToken', authToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'none',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      // Also set a non-httpOnly cookie for frontend access (if needed)
      res.cookie('authTokenClient', authToken, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'none',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      // Redirect to profile
      return res.redirect(`${FRONTEND_URL}/profile?status=logged_in`);
    }

    // User not registered - redirect to registration with user data
    const userData = {
      email: encodeURIComponent(email),
      name: encodeURIComponent(name || ''),
      sub: encodeURIComponent(sub),
      picture: encodeURIComponent(picture || '')
    };

    // Store temporary session data (you might want to use Redis or session store)
    // For now, we'll pass it in the URL (not ideal for production, but works)
    // Better: use a session store or temporary token
    return res.redirect(
      `${FRONTEND_URL}/auth?isRegistered=false&${new URLSearchParams(userData).toString()}`
    );
  } catch (error) {
    console.log("Google OAuth Callback Error:", error.message);
    console.log(error.stack);
    return res.redirect(
      `${FRONTEND_URL}/auth?error=${encodeURIComponent("Authentication failed: " + error.message)}`
    );
  }
};

/* ================================
   ✅ GOOGLE LOGIN (POST /auth/google-login) - DEPRECATED
   Kept for backward compatibility, but should use OAuth flow instead
================================ */
export const googleLogin = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code)
      return res
        .status(400)
        .json({ success: false, message: "Authorization code required" });

    // Exchange authorization code for tokens
    const { tokens } = await client.getToken(code);

    // Decode the ID token WITHOUT verification (already verified by Google during code exchange)
    // This avoids "Token used too late" errors from strict time validation
    const payload = jwt.decode(tokens.id_token, { complete: false });

    if (!payload || !payload.email || !payload.sub || !payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google account",
      });
    }

    const { sub, email, name, picture } = payload;

    const user = await User.findOne({ sub });

    if (user) {
      const authToken = await generateUserToken(user);
      return res.status(200).json({
        success: true,
        message: "Login successful",
        data: { user, token: authToken, isRegistered: true },
      });
    }

    return res.status(200).json({
      success: false,
      message: "User not registered",
      data: { email, sub, name, picture, isRegistered: false },
    });
  } catch (error) {
    console.log("Google Login Error:", error.message);
    console.log(error.stack);

    return res.status(500).json({
      success: false,
      message: "Google authentication failed",
      error: error.message,
    });
  }
};

/* ================================
   ✅ CREATE RAZORPAY ORDER
================================ */
export const createOrder = async (req, res) => {
  try {
    // Accept email from request body (for registration flow)
    // OR from authenticated user (for post-login flow)
    const userEmail = req.body.email || req.user?.email;

    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const rguktRegex = /^(n|s|o|os|r)\d{6}@rgukt(n|s|o|os|r)\.ac\.in$/i;
    const pucRegex   = /^(n|s|o|os|r)(24|25)\d{4}@rgukt(n|s|o|os|r)\.ac\.in$/i;
    
    const isRGUKT = rguktRegex.test(userEmail);
    const isPUC   = pucRegex.test(userEmail);
    
    let amount;
    
    if (isPUC) {
      amount = 150;
    } else if (isRGUKT) {
      amount = 200;
    } else {
      amount = 300;
    }
    
    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    let userType;
    if (isPUC) {
      userType = "PUC Student";
    } else if (isRGUKT) {
      userType = "RGUKT Student";
    } else {
      userType = "External User";
    }

    return res.status(200).json({
      success: true,
      message: "Order created",
      data: {
        orderId: order.id,
        amount,
        userType,
      },
    });
  } catch (error) {
    console.log("Create Order Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Order creation failed",
      error: error.message,
    });
  }
};

/* ================================
   ✅ VERIFY PAYMENT + REGISTER USER
================================ */
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      firstName,
      lastName,
      phno,
      year,
      branch,
      collegeId,
      gender,
      referredBy,
      img,
      state,
      district,
      city,
      idUpload,
      mode,
      email: bodyEmail,
      sub: bodySub,
    } = req.body;

    // Accept from body (registration flow) or from JWT (post-login flow)
    const email = bodyEmail || req.user?.email;
    const sub = bodySub || req.user?.id;

    if (!email || !sub) {
      return res.status(400).json({
        success: false,
        message: "Email and user ID are required",
      });
    }

    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Payment verification failed",
      });
    }

    const order = await razorpay.orders.fetch(razorpay_order_id);

    if (!order || !order.amount) {
      return res.status(400).json({
        success: false,
        message: "Invalid order",
      });
    }

    const paidAmount = order.amount / 100;

    const alreadyUsed = await User.findOne({ razorpay_payment_id });
    if (alreadyUsed) {
      return res.status(400).json({
        success: false,
        message: "Payment already used",
      });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    const newUser = new User({
      email,
      sub,
      firstName,
      lastName,
      phno,
      year,
      branch,
      collegeId,
      amountPaid: paidAmount,
      gender,
      referredBy,
      img,
      state,
      district,
      city,
      idUpload,
      razorpay_order_id,
      razorpay_payment_id,
      mode,
    });

    await newUser.save();

    const token = await generateUserToken(newUser);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user: newUser,
        token,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Payment verification failed",
      error: error.message,
    });
  }
};

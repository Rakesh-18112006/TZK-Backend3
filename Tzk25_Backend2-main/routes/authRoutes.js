import express from 'express';
import {
  initiateGoogleOAuth,
  googleOAuthCallback,
  googleLogin,
  createOrder,
  verifyPayment
} from '../controllers/authController.js';

const router = express.Router();

// Google OAuth routes (backend handles full flow)
router.get('/google', initiateGoogleOAuth);
router.get('/google/callback', googleOAuthCallback);

// Legacy endpoint (kept for backward compatibility)
router.post('/google-login', googleLogin);

// Create Razorpay order
router.post('/create-order', createOrder);

// Verify payment and create user
router.post('/verify-payment', verifyPayment);

export default router;


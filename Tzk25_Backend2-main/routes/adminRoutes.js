import express from 'express';
import {
  adminLogin,
  createAdmin,
  getAdminProfile
} from '../controllers/adminController.js';
import {registerUser} from '../controllers/userController.js';

import adminTokenCheck from "../middlewares/adminTokenCheck.js";

const router = express.Router();

// Admin login (public)
router.post('/login', adminLogin);

// Create admin (protected - only existing admins can create new admins)
router.post('/create', adminTokenCheck,createAdmin);

// Get admin profile (protected)
router.get('/profile', adminTokenCheck, getAdminProfile);

router.post('/user/register',adminTokenCheck,registerUser);
export default router;


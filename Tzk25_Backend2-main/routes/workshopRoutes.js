import express from 'express';
import {
  getAllWorkshops,
  getWorkshopById,
  createWorkshop,
  updateWorkshop,
  deleteWorkshop,
  registerForWorkshop
} from '../controllers/workshopController.js';
import { checkDuplicateWorkshopName } from '../middlewares/validation.js';
import adminTokenCheck from '../middlewares/adminTokenCheck.js';
import { verifyUserToken } from '../middlewares/auth.js';


const router = express.Router();

// Public routes
router.get('/', getAllWorkshops);
router.get('/:id', getWorkshopById);

// User route (register for workshop)
router.post('/register/:id', verifyUserToken, registerForWorkshop);

// Admin routes
router.post('/', adminTokenCheck,checkDuplicateWorkshopName, createWorkshop);
router.put('/:id', adminTokenCheck, updateWorkshop);
router.delete('/:id', adminTokenCheck, deleteWorkshop);

export default router;
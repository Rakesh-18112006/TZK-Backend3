import express from "express";
import {
  getAllEvents,
  getEventById,
  eventRegistration,
  createEvent,
  updateEvent,
  deleteEvent
} from "../controllers/eventController.js";
import adminTokenCheck from '../middlewares/adminTokenCheck.js';
import { verifyUserToken } from "../middlewares/auth.js";


const router = express.Router();

router.get("/", getAllEvents);
router.get("/:id", getEventById);
router.post("/register/:id", verifyUserToken, eventRegistration);
router.post("/create", adminTokenCheck, createEvent);
router.put("/update/:id", adminTokenCheck, updateEvent);
router.delete("/delete/:id", adminTokenCheck, deleteEvent);

export default router;

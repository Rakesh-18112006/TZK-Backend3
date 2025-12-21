import express from "express";
import {
  getAllHackathons,
  getHackathonById,
  hackathonRegistration,
  createHackathon,
  updateHackathon,
  deleteHackathon
} from "../controllers/hackathonController.js";
import adminTokenCheck from '../middlewares/adminTokenCheck.js';
import { verifyUserToken } from "../middlewares/auth.js";

const router = express.Router();

router.get("/", getAllHackathons);
router.get("/:id", getHackathonById);
router.post("/register/:id", verifyUserToken, hackathonRegistration);
router.post("/create", adminTokenCheck, createHackathon);
router.put("/update/:id", adminTokenCheck, updateHackathon);
router.delete("/delete/:id", adminTokenCheck, deleteHackathon);

export default router;


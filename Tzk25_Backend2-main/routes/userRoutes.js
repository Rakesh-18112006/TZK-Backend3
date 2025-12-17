import express from "express";
import {
  addCredits,
  fetchUser,
  fetchUsers,
  fetchUserById,
  createOrder,
  paymentVerification,
  getTopReferrals,
  editUser,
  deleteUser,
  userDeatilsonScan,
  toggleIsDeletedAccount,
  getMyEvents,
  getMyWorkshops
} from "../controllers/userController.js";
import { verifyUserToken } from "../middlewares/auth.js";
import adminTokenCheck from "../middlewares/adminTokenCheck.js";

const router = express.Router();

router.put("/edit/:id", adminTokenCheck, editUser);
router.delete("/userdelete/:id",adminTokenCheck, deleteUser);
router.get("/getAll", adminTokenCheck, fetchUsers);
router.get("/", verifyUserToken, fetchUser);
router.put("/addcredits", addCredits);
router.post("/order/create", createOrder);
router.post("/order/verify", paymentVerification);

router.get("/refs/top", getTopReferrals);

// Route to handle QR code scanning
router.get("/user-info/:userId", userDeatilsonScan);

router.get("/my-events", verifyUserToken, getMyEvents);
router.get("/my-workshops", verifyUserToken,getMyWorkshops);
//fetch User by ID only done by ADMIN
router.get("/:id", adminTokenCheck, fetchUserById);
export default router;

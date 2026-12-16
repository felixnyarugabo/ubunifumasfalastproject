
import express from "express";
import { changeEmail } from "../controllers/accountController.js";

import {
  login,
  getProfile,
  registerStudent,
  registerTeacher,
  forgotPassword,
  resetPassword,
 changePassword
} from "../controllers/authController.js";

import {
  authenticateToken
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public registration
router.post("/register/student", registerStudent);
router.post("/register/teacher", registerTeacher);

// Login
router.post("/login", login);

// Password recovery
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Authenticated profile
router.get("/profile", authenticateToken, getProfile);
router.post("/change-password", authenticateToken, changePassword);
router.patch("/change-email", authenticateToken, changeEmail);
export default router;


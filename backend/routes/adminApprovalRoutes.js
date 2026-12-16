import express from "express";

import {
  getPendingApplications,
  approveApplication,
  rejectApplication
} from "../controllers/adminApprovalController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only administrators can access these endpoints
router.use(authenticateToken, authorizeRoles("admin"));

router.get("/pending", getPendingApplications);
router.patch("/:userId/approve", approveApplication);
router.patch("/:userId/reject", rejectApplication);

export default router;
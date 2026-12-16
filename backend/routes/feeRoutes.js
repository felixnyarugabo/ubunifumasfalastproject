
import express from "express";

import {
  getFees,
  getFeeById,
  createFee,
  updateFee,
  deleteFee
} from "../controllers/feeController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All fee management routes require administrator access.
router.use(authenticateToken, authorizeRoles("admin"));

router.get("/", getFees);
router.get("/:id", getFeeById);
router.post("/", createFee);
router.put("/:id", updateFee);
router.delete("/:id", deleteFee);

export default router;

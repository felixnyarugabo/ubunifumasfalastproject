
import express from "express";

import {
  getResults,
  getResultById,
  createResult,
  updateResult,
  deleteResult
} from "../controllers/resultController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only authenticated administrators can access result management.
router.use(authenticateToken, authorizeRoles("admin"));

router.get("/", getResults);
router.get("/:id", getResultById);
router.post("/", createResult);
router.put("/:id", updateResult);
router.delete("/:id", deleteResult);

export default router;

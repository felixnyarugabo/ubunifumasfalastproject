
import express from "express";

import {
  getExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam
} from "../controllers/examController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All exam routes require login.
router.use(authenticateToken);

// Admin and teachers can view exams.
router.get("/", authorizeRoles("admin", "teacher"), getExams);
router.get("/:id", authorizeRoles("admin", "teacher"), getExamById);

// Only administrators can manage exams.
router.post("/", authorizeRoles("admin"), createExam);
router.put("/:id", authorizeRoles("admin"), updateExam);
router.delete("/:id", authorizeRoles("admin"), deleteExam);

export default router;

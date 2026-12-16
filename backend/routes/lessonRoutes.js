
import express from "express";

import {
  createLesson,
  getCourseLessons,
  deleteLesson
} from "../controllers/lessonController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: View lessons in a course
router.get("/course/:courseId", getCourseLessons);

// Teacher: Add a lesson
router.post(
  "/",
  authenticateToken,
  authorizeRoles("teacher"),
  createLesson
);

// Teacher: Delete a lesson
router.delete(
  "/:lessonId",
  authenticateToken,
  authorizeRoles("teacher"),
  deleteLesson
);

export default router;

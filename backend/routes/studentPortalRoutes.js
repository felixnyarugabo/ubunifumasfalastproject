
import express from "express";

import {
  getMyStudentProfile,
  getPublishedStudentCourses,
  enrollInCourse,
  getMyEnrolledCourses,
  getStudentCourseLessons,
  getStudentLessonMaterials,
  completeStudentLesson,
  uncompleteStudentLesson,
  getCourseCertificate
} from "../controllers/studentPortalController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Protect all student portal routes
router.use(authenticateToken, authorizeRoles("student"));

// Get student profile
router.get("/me", getMyStudentProfile);

// Get published courses
router.get("/courses", getPublishedStudentCourses);

// Enroll in a course
router.post("/courses/:courseId/enroll", enrollInCourse);

// Get student's enrolled courses
router.get("/my-courses", getMyEnrolledCourses);

// Get lessons in a course
router.get("/courses/:courseId/lessons", getStudentCourseLessons);

// Mark lesson as completed
router.post("/lessons/:lessonId/complete", completeStudentLesson);

// Mark lesson as incomplete
router.delete("/lessons/:lessonId/complete", uncompleteStudentLesson);

// Get learning materials for a lesson
router.get("/lessons/:lessonId/materials", getStudentLessonMaterials);

// Get course certificate
router.get("/courses/:courseId/certificate", getCourseCertificate);

export default router;

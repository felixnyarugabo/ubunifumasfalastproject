
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import {
  createCourse,
  getMyCourses,
  getPublishedCourses,
  publishCourse
} from "../controllers/courseController.js";

import {
  getAdminCourses,
  createAdminCourse,
  updateAdminCourseStatus
} from "../controllers/adminCourseController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Course thumbnail upload directory
const uploadDirectory = path.join(
  process.cwd(),
  "uploads",
  "courses"
);

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const uniqueName =
      Date.now() + "-" +
      Math.round(Math.random() * 1e9) +
      extension;

    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG, and WEBP images are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// PUBLIC: Published course catalogue
router.get("/published", getPublishedCourses);

// ADMIN: Manage all courses
router.get(
  "/admin",
  authenticateToken,
  authorizeRoles("admin"),
  getAdminCourses
);

// ADMIN: Create course with thumbnail
router.post(
  "/admin",
  authenticateToken,
  authorizeRoles("admin"),
  upload.single("thumbnail"),
  createAdminCourse
);

// ADMIN: Publish, unpublish, or archive course
router.patch(
  "/admin/:courseId/status",
  authenticateToken,
  authorizeRoles("admin"),
  updateAdminCourseStatus
);

// TEACHER: Create a course
router.post(
  "/",
  authenticateToken,
  authorizeRoles("teacher"),
  createCourse
);

// TEACHER: View their courses
router.get(
  "/my-courses",
  authenticateToken,
  authorizeRoles("teacher"),
  getMyCourses
);

// TEACHER: Publish their course
router.patch(
  "/:courseId/publish",
  authenticateToken,
  authorizeRoles("teacher"),
  publishCourse
);

export default router;


import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import {
  uploadMaterial,
  getLessonMaterials
} from "../controllers/materialController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

const uploadDirectory = path.join(
  process.cwd(),
  "uploads",
  "materials"
);

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname).toLowerCase();

    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = [
    ".pdf",
    ".mp4",
    ".webm",
    ".doc",
    ".docx",
    ".ppt",
    ".pptx"
  ];

  const extension = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(extension)) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported file type."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024
  }
});

router.get("/lesson/:lessonId", getLessonMaterials);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("teacher"),
  upload.single("file"),
  uploadMaterial
);

export default router;


import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

import {
  getCommunityMessages,
  sendCommunityMessage,
  deleteCommunityMessage
} from "../controllers/communityController.js";

const router = express.Router();

const uploadDirectory = path.join(
  process.cwd(),
  "uploads",
  "community"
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
  const allowedMimeTypes = [
    /^image\//,
    /^video\//,
    /^audio\//
  ];

  const isAllowed = allowedMimeTypes.some((type) =>
    type.test(file.mimetype)
  );

  if (isAllowed) {
    cb(null, true);
  } else {
    cb(new Error("Only image, video, and audio files are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 30 * 1024 * 1024
  }
});

// All community members can view messages
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin", "teacher", "student"),
  getCommunityMessages
);

// All community members can send messages
router.post(
  "/",
  authenticateToken,
  authorizeRoles("admin", "teacher", "student"),
  upload.single("file"),
  sendCommunityMessage
);

// All community members can request deletion.
// The controller checks ownership and admin permissions.
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("admin", "teacher", "student"),
  deleteCommunityMessage
);

export default router;

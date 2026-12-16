
import express from "express";

import {
    getSubjects,
    getSubjectById,
    createSubject,
    updateSubject,
    deleteSubject
} from "../controllers/subjectController.js";

import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All subject routes require authentication.
router.use(authenticateToken);

// Admin and teachers can view subjects.
router.get("/", authorizeRoles("admin", "teacher"), getSubjects);
router.get("/:id", authorizeRoles("admin", "teacher"), getSubjectById);

// Only administrators can manage subjects.
router.post("/", authorizeRoles("admin"), createSubject);
router.put("/:id", authorizeRoles("admin"), updateSubject);
router.delete("/:id", authorizeRoles("admin"), deleteSubject);

export default router;

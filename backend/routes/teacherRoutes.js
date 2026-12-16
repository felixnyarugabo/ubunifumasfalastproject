
import express from "express";

import {
    getTeachers,
    getTeacherById,
    createTeacher,
    updateTeacher,
    deleteTeacher
} from "../controllers/teacherController.js";

import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

// Admin and teachers can view teacher records.
router.get("/", authorizeRoles("admin", "teacher"), getTeachers);
router.get("/:id", authorizeRoles("admin", "teacher"), getTeacherById);

// Only admin can manage teacher records.
router.post("/", authorizeRoles("admin"), createTeacher);
router.put("/:id", authorizeRoles("admin"), updateTeacher);
router.delete("/:id", authorizeRoles("admin"), deleteTeacher);

export default router;

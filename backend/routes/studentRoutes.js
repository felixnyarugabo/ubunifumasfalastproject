
import express from "express";

import {
    getStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent
} from "../controllers/studentController.js";

import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All student record routes require login.
router.use(authenticateToken);

// Admin and teachers can view student records.
router.get("/", authorizeRoles("admin", "teacher"), getStudents);
router.get("/:id", authorizeRoles("admin", "teacher"), getStudentById);

// Only administrators can manage student records.
router.post("/", authorizeRoles("admin"), createStudent);
router.put("/:id", authorizeRoles("admin"), updateStudent);
router.delete("/:id", authorizeRoles("admin"), deleteStudent);

export default router;

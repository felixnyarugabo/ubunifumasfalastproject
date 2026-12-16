
import express from "express";

import {
    getAttendance,
    getAttendanceById,
    createAttendance,
    updateAttendance,
    deleteAttendance
} from "../controllers/attendanceController.js";

import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

// Admin and teachers can view attendance.
router.get("/", authorizeRoles("admin", "teacher"), getAttendance);
router.get("/:id", authorizeRoles("admin", "teacher"), getAttendanceById);

// Admin and teachers can record and update attendance.
router.post("/", authorizeRoles("admin", "teacher"), createAttendance);
router.put("/:id", authorizeRoles("admin", "teacher"), updateAttendance);

// Only admin can delete attendance records.
router.delete("/:id", authorizeRoles("admin"), deleteAttendance);

export default router;

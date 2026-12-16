
import express from "express";

import {
    getClasses,
    getClassById,
    createClass,
    updateClass,
    deleteClass
} from "../controllers/classController.js";

import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

// Admin and teachers can view classes.
router.get("/", authorizeRoles("admin", "teacher"), getClasses);
router.get("/:id", authorizeRoles("admin", "teacher"), getClassById);

// Only admin can manage classes.
router.post("/", authorizeRoles("admin"), createClass);
router.put("/:id", authorizeRoles("admin"), updateClass);
router.delete("/:id", authorizeRoles("admin"), deleteClass);

export default router;

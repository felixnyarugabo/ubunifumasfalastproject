import express from "express";

import {
    getTimetable,
    getLessonById,
    createLesson,
    updateLesson,
    deleteLesson
} from "../controllers/timetableController.js";

const router = express.Router();

router.get("/", getTimetable);
router.get("/:id", getLessonById);
router.post("/", createLesson);
router.put("/:id", updateLesson);
router.delete("/:id", deleteLesson);

export default router;
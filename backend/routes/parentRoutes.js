
import express from "express";

import {
    getParents,
    getParentById,
    createParent,
    updateParent,
    deleteParent
} from "../controllers/parentController.js";

import {
    authenticateToken,
    authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only authenticated administrators can manage parent records.
router.use(authenticateToken, authorizeRoles("admin"));

router.get("/", getParents);
router.get("/:id", getParentById);
router.post("/", createParent);
router.put("/:id", updateParent);
router.delete("/:id", deleteParent);

export default router;

import express from "express";
import {
  requireMainAdmin,
  getOfficials,
  createOfficial,
  updateOfficialStatus
} from "../controllers/officialController.js";
import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";
const router = express.Router();
router.use(authenticateToken, authorizeRoles("admin"), requireMainAdmin);
router.get("/", getOfficials);
router.post("/", createOfficial);
router.patch("/:id/status", updateOfficialStatus);
export default router;

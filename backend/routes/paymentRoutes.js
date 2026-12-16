
import express from "express";

import {
  getPayments,
  getPaymentById,
  createPayment,
  deletePayment
} from "../controllers/paymentController.js";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only authenticated administrators can manage payments.
router.use(authenticateToken, authorizeRoles("admin"));

router.get("/", getPayments);
router.get("/:id", getPaymentById);
router.post("/", createPayment);
router.delete("/:id", deletePayment);

export default router;

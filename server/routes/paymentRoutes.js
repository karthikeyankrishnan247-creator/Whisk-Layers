// server/routes/paymentRoutes.js
import express from "express";
import { createCheckoutSession, confirmStripeSession } from "../controllers/stripeController.js";
import { auth as protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Stripe endpoints only. Razorpay removed in favor of Stripe.
router.post('/stripe/create-session', protect, createCheckoutSession);
router.post('/stripe/confirm', protect, confirmStripeSession);

export default router;

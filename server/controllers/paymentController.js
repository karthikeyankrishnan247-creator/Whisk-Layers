// server/controllers/paymentController.js
/**
 * Razorpay integration removed.
 * This file retains placeholder endpoints so any existing route imports don't crash.
 * Use the Stripe endpoints implemented in `controllers/stripeController.js` instead.
 */
import Order from "../models/Order.js";

export const createRazorpayOrder = async (req, res) => {
  return res.status(410).json({
    message: "Razorpay integration has been removed. Please use Stripe endpoints at /api/payments/stripe/*"
  });
};

export const verifyPaymentAndCreateOrder = async (req, res) => {
  return res.status(410).json({
    message: "Razorpay integration has been removed. Please use Stripe endpoints at /api/payments/stripe/*"
  });
};

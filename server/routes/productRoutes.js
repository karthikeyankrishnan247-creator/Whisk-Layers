// server/routes/productRoutes.js
import express from "express";
import { listProducts, getProduct, productsByBakery, createProduct, updateProduct, deleteProduct } from "../controllers/productController.js";
import { auth as protect, isAdmin } from "../middleware/authMiddleware.js";
const router = express.Router();
router.get("/", listProducts);
router.get("/bakery/:bakeryId", productsByBakery);
router.get("/:id", getProduct);

// Admin CRUD
router.post("/", protect, isAdmin, createProduct);
router.put("/:id", protect, isAdmin, updateProduct);
router.delete("/:id", protect, isAdmin, deleteProduct);

export default router;

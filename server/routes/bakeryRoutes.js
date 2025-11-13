// server/routes/bakeryRoutes.js
import express from "express";
import { listBakeries, createBakery, updateBakery, deleteBakery } from "../controllers/bakeryController.js";
import { auth as protect, isAdmin } from "../middleware/authMiddleware.js";
const router = express.Router();
router.get("/", listBakeries);
router.post("/", protect, isAdmin, createBakery);
router.put("/:id", protect, isAdmin, updateBakery);
router.delete("/:id", protect, isAdmin, deleteBakery);
export default router;

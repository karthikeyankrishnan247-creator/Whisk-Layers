// server/models/Product.js
import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },
  image: String, // "cake1.jpg" or "/images/cake1.jpg"
  bakery: { type: mongoose.Schema.Types.ObjectId, ref: "Bakery", default: null },
  customizable: { type: Boolean, default: true },
  imageNum: { type: Number, default: null } // Stores assigned image number (1-8) for uniqueness
}, { timestamps: true });

export default mongoose.model("Product", ProductSchema);

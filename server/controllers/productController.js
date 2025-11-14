// server/controllers/productController.js
import Product from "../models/Product.js";
import mongoose from "mongoose";

// Helper function to get relevant image based on product name
const getRelevantImage = (productName) => {
  const name = (productName || "").toLowerCase().trim();
  
  // Map keywords to specific images
  const imageMap = {
    // Croissant varieties
    croissant: "/images/croissant.jpg",
    "butter croissant": "/images/croissant.jpg",
    "french croissant": "/images/croissant.jpg",
    "chocolate croissant": "/images/croissant.jpg",
    "almond croissant": "/images/croissant.jpg",
    
    // Donut varieties
    donut: "/images/donut.jpg",
    donuts: "/images/donut.jpg",
    "glazed donut": "/images/donut.jpg",
    "chocolate donut": "/images/donut.jpg",
    "sprinkle donut": "/images/donut.jpg",
    "jelly donut": "/images/donut.jpg",
    
    // Pastry varieties
    pastry: "/images/pastry.jpg",
    "danish pastry": "/images/pastry.jpg",
    "fruit pastry": "/images/pastry.jpg",
    eclair: "/images/pastry.jpg",
    tart: "/images/pastry.jpg",
    "cheese danish": "/images/pastry.jpg",
    
    // Specific cake types
    "chocolate dream": "/images/cake1.jpg",
    "chocolate cake": "/images/cake1.jpg",
    "brownie": "/images/cake1.jpg",
    "nutty brownie": "/images/cake1.jpg",
    "black forest": "/images/cake1.jpg",
    
    "strawberry": "/images/cake2.jpg",
    "strawberry delight": "/images/cake2.jpg",
    "red velvet": "/images/cake2.jpg",
    
    "vanilla": "/images/cake3.jpg",
    "vanilla classic": "/images/cake3.jpg",
    "lemon": "/images/cake3.jpg",
    "lemon drizzle": "/images/cake3.jpg",
    
    "cheesecake": "/images/cake4.jpg",
    "blueberry cheesecake": "/images/cake4.jpg",
    "berry cheesecake": "/images/cake4.jpg",
    
    "opera cake": "/images/cake5.jpg",
    "tiramisu": "/images/cake5.jpg",
    
    "carrot": "/images/cake6.jpg",
    "carrot cake": "/images/cake6.jpg",
    
    "mousse": "/images/cake7.jpg",
    "chocolate mousse": "/images/cake7.jpg",
    
    "ice cream": "/images/cake8.jpg",
    "ice cream cake": "/images/cake8.jpg",
    "frozen cake": "/images/cake8.jpg",
  };
  
  // Check for exact or partial matches
  for (const [keyword, imagePath] of Object.entries(imageMap)) {
    if (name.includes(keyword)) {
      return imagePath;
    }
  }
  
  // If no specific match, use cake1-8 based on name hash
  const nameHash = productName.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const imageNum = (nameHash % 8) + 1;
  return `/images/cake${imageNum}.jpg`;
};

export const listProducts = async (req, res) => {
  try {
    const products = await Product.find().populate("bakery");
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: "Failed to load products" });
  }
};

export const getProduct = async (req, res) => {
  try {
    const id = req.params.id;
    let p = null;
    // if id is a valid ObjectId use findById; otherwise try to find by string _id or name
    if (mongoose.Types.ObjectId.isValid(id)) {
      p = await Product.findById(id).populate("bakery");
    } else {
      // id is not a valid ObjectId — try to find by name only to avoid CastError
      p = await Product.findOne({ name: id }).populate("bakery");
    }
    if (!p) return res.status(404).json({ message: "Product not found" });
    res.json(p);
  } catch (err) {
    console.error('getProduct error:', err);
    res.status(500).json({ message: "Failed to fetch product" });
  }
};

export const productsByBakery = async (req, res) => {
  try {
    const bakeryId = req.params.bakeryId;
    const products = await Product.find({ bakery: bakeryId }).populate("bakery");
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch bakery products" });
  }
};

export const createProduct = async (req, res) => {
  try {
    let { name, description, price, image, bakery, customizable } = req.body;
    let imageNum = null;
    
    // Auto-generate PRODUCT image if not provided
    if (!image) {
      // Use intelligent image selection based on product name
      image = getRelevantImage(name);
      
      // Extract image number for storage (if it's a cake image)
      const match = image.match(/cake(\d+)/);
      if (match) {
        imageNum = parseInt(match[1]);
      }
    }
    
    const p = await Product.create({ name, description, price, image, bakery, customizable, imageNum });
    res.status(201).json(p);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Product not found' });
    
    // RBAC: Check if the admin owns this product's bakery
    if (req.user && req.user.id) {
      const { default: User } = await import("../models/User.js");
      const adminUser = await User.findById(req.user.id);
      if (!adminUser || !p.bakery || String(adminUser.bakery) !== String(p.bakery)) {
        return res.status(403).json({ message: 'You can only edit products from your bakery' });
      }
    }
    
    p.name = req.body.name || p.name;
    p.description = req.body.description || p.description;
    p.price = req.body.price != null ? req.body.price : p.price;
    p.image = req.body.image || p.image;
    p.bakery = req.body.bakery || p.bakery;
    p.customizable = req.body.customizable != null ? req.body.customizable : p.customizable;
    await p.save();
    res.json(p);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const p = await Product.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Product not found' });
    
    // RBAC: Check if the admin owns this product's bakery
    if (req.user && req.user.id) {
      const { default: User } = await import("../models/User.js");
      const adminUser = await User.findById(req.user.id);
      if (!adminUser || !p.bakery || String(adminUser.bakery) !== String(p.bakery)) {
        return res.status(403).json({ message: 'You can only delete products from your bakery' });
      }
    }
    
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

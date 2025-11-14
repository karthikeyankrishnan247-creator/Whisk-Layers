// server/controllers/bakeryController.js
import Bakery from "../models/Bakery.js";
import User from "../models/User.js";

export const listBakeries = async (req, res) => {
  try {
    const bakeries = await Bakery.find();
    res.json(bakeries);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch bakeries" });
  }
};

export const createBakery = async (req, res) => {
  try {
    let { name, location, image } = req.body;
    let imageNum = null;
    
    // Auto-generate BAKERY image if not provided
    if (!image) {
      // Assign next available image number (1-6)
      // This ensures each bakery gets a unique image
      const usedNumbers = await Bakery.find({}, 'imageNum').lean();
      const usedSet = new Set(usedNumbers.map(b => b.imageNum).filter(n => n));
      
      // Find first available number between 1-6
      for (let i = 1; i <= 6; i++) {
        if (!usedSet.has(i)) {
          imageNum = i;
          break;
        }
      }
      
      // If all 6 are taken, cycle back to 1
      if (imageNum === null) imageNum = 1;
      
      image = `/images/bakery${imageNum}.jpg`;
    }
    
    const b = await Bakery.create({ name, location, image, imageNum });
    console.log('🏪 Bakery created:', b._id, 'name:', name);
    
    // Auto-assign the admin creating the bakery to it (if admin is logged in)
    const adminUserId = req.user?.id || req.user?._id;
    console.log('👤 Admin user ID:', adminUserId);
    if (adminUserId) {
      try {
        const updatedUser = await User.findByIdAndUpdate(adminUserId, { bakery: b._id }, { new: true });
        console.log('✅ Admin assigned to bakery:', adminUserId, '-> bakery:', b._id, 'User after update:', updatedUser?.bakery);
      } catch (assignErr) {
        console.error('❌ Error assigning admin to bakery:', assignErr);
      }
    } else {
      console.log('⚠️ No admin user ID in request');
    }
    
    res.status(201).json(b);
  } catch (err) {
    console.error('❌ Error creating bakery:', err);
    res.status(500).json({ message: err.message });
  }
};

export const updateBakery = async (req, res) => {
  try {
    const b = await Bakery.findById(req.params.id);
    if (!b) return res.status(404).json({ message: 'Bakery not found' });
    
    // RBAC: Check if the admin is assigned to this bakery
    if (req.user && req.user.id) {
      const { default: User } = await import("../models/User.js");
      const adminUser = await User.findById(req.user.id);
      if (!adminUser || String(adminUser.bakery) !== String(b._id)) {
        return res.status(403).json({ message: 'You can only edit your own bakery' });
      }
    }
    
    b.name = req.body.name || b.name;
    b.location = req.body.location || b.location;
    b.image = req.body.image || b.image;
    await b.save();
    res.json(b);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteBakery = async (req, res) => {
  try {
    const b = await Bakery.findById(req.params.id);
    if (!b) return res.status(404).json({ message: 'Bakery not found' });
    
    // RBAC: Check if the admin is assigned to this bakery
    if (req.user && req.user.id) {
      const { default: User } = await import("../models/User.js");
      const adminUser = await User.findById(req.user.id);
      if (!adminUser || String(adminUser.bakery) !== String(b._id)) {
        return res.status(403).json({ message: 'You can only delete your own bakery' });
      }
    }
    
    await Bakery.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

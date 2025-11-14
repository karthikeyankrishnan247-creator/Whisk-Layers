import express from "express";
import mongoose from 'mongoose';
import Order from "../models/Order.js";
import User from "../models/User.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { auth as protect, isAdmin } from "../middleware/authMiddleware.js";

const router = express.Router();

// Update order status (for tracking demo) - UNCHANGED
router.patch('/:id', protect, async (req, res) => {
  console.log('=== PATCH /api/orders/:id route hit ===', req.params.id, req.body);
  try {
    // Log at the very top to confirm route is hit and show incoming data
    console.log('PATCH /api/orders/:id route hit', {
      orderId: req.params.id,
      body: req.body,
      headers: req.headers,
      user: req.user
    });
    const { status } = req.body;
    console.log('[PATCH /api/orders/:id] user:', req.user?._id, 'orderId:', req.params.id, 'status:', status);
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) {
      console.log('[PATCH /api/orders/:id] Order not found for user:', req.user?._id, 'orderId:', req.params.id);
      return res.status(404).json({ message: 'Order not found' });
    }
    if (status) order.status = status;
    // If delivered and paymentMethod is cash, set paymentStatus to Paid
    if (status && status.toLowerCase() === 'delivered' && order.paymentMethod === 'cash') {
      order.paymentStatus = 'Paid';
    }
    await order.save();
    res.json(order);
  } catch (err) {
    console.error('[PATCH /api/orders/:id] Error:', err);
    res.status(500).json({ message: err.message });
  }
});

// Place order - UPDATED
router.post("/", protect, async (req, res) => {
    try {
        // 💡 NEW FIELDS ADDED HERE: paymentMode, paymentWay, finalAmount
        const { 
                paymentMethod, paymentStatus, onlineType, address, 
                paymentMode, paymentWay, finalAmount 
        } = req.body;

        // If client provided an explicit items payload (for virtual/local-only items), use it
        const itemsFromBody = Array.isArray(req.body.items) ? req.body.items : null;

        let orderItems = [];
        let totalAmount = 0;

        if (itemsFromBody && itemsFromBody.length > 0) {
            // Build order items from provided payload. Payload shape expected: [{ productId?, name?, unitPrice, quantity, customization? }]
            for (const it of itemsFromBody) {
                const qty = Number(it.quantity) || 1;
                const unit = Number(it.unitPrice) || 0;
                const price = unit * qty;
                const productId = it.productId && mongoose.Types.ObjectId.isValid(it.productId) ? it.productId : null;
                // Store display name and unitPrice when provided so local/virtual orders can show details
                const name = it.name || it.productName || null;
                orderItems.push({ product: productId, quantity: qty, customization: it.customization || '', price, name, unitPrice: unit });
                totalAmount += price;
            }
        } else {
            // Fallback to server-side cart
            const cartItems = await Cart.find({ user: req.user._id }).populate("product");
            if (cartItems.length === 0) return res.status(400).json({ message: "Cart is empty" });

            const validCartItems = cartItems.filter(item => item.product && item.product._id);
            if (validCartItems.length === 0) return res.status(400).json({ message: "No valid products in cart" });

            orderItems = validCartItems.map(c => ({
                product: c.product._id,
                quantity: c.quantity,
                customization: c.customization,
                price: c.product.price * c.quantity
            }));
            totalAmount = orderItems.reduce((acc, item) => acc + item.price, 0);
        }

        const order = await Order.create({
            user: req.user._id,
            orderItems,
            totalAmount,
            address,
            status: "Placed",
            paymentMethod: paymentMethod || 'cash',
            paymentStatus: paymentStatus || (paymentMethod === 'online' ? 'Paid' : 'Pending'),
            onlineType: onlineType || null,
            paymentMode,
            paymentWay,
            finalAmount: finalAmount || totalAmount
        });

        // If items were provided from body, clear the server cart to avoid duplicates
        if (itemsFromBody && itemsFromBody.length > 0) {
            await Cart.deleteMany({ user: req.user._id });
        } else {
            // original behavior: clear cart after order
            await Cart.deleteMany({ user: req.user._id });
        }

        // Return populated order
        const populatedOrder = await Order.findById(order._id).populate('orderItems.product');
        res.json({ order: populatedOrder });
            // Demo auto-advance: if client requested demo=true or server ENV AUTO_ADVANCE=true,
            // schedule background updates to simulate order progress (for demo/testing only).
            const enableDemo = req.body.demo === true || String(process.env.AUTO_ADVANCE).toLowerCase() === 'true';
            if (enableDemo) {
                try {
                    const orderId = order._id;
                    console.log('Demo auto-advance enabled for order', orderId);
                    // Confirm after 5s
                    setTimeout(async () => {
                        try {
                            await Order.findByIdAndUpdate(orderId, { status: 'Confirmed' });
                            console.log('Order', orderId, 'status set to Confirmed (demo)');
                        } catch (e) { console.error('Demo advance error (Confirmed):', e); }
                    }, 5000);
                    // Preparing after 15s
                    setTimeout(async () => {
                        try {
                            await Order.findByIdAndUpdate(orderId, { status: 'Preparing' });
                            console.log('Order', orderId, 'status set to Preparing (demo)');
                        } catch (e) { console.error('Demo advance error (Preparing):', e); }
                    }, 15000);
                    // Out for delivery after 30s
                    setTimeout(async () => {
                        try {
                            await Order.findByIdAndUpdate(orderId, { status: 'Out for Delivery' });
                            console.log('Order', orderId, 'status set to Out for Delivery (demo)');
                        } catch (e) { console.error('Demo advance error (Out for Delivery):', e); }
                    }, 30000);
                    // Delivered after 50s — mark payment Paid for COD and cascade status to items
                    setTimeout(async () => {
                        try {
                            const o = await Order.findById(orderId);
                            if (!o) return;
                            o.status = 'Delivered';
                            if (o.paymentMethod === 'cash') {
                                o.paymentStatus = 'Paid';
                            }
                            // Cascade status to all items when order reaches Delivered
                            o.orderItems.forEach(item => {
                                item.status = 'Delivered';
                            });
                            await o.save();
                            console.log('Order', orderId, 'status set to Delivered (demo)');
                        } catch (e) { console.error('Demo advance error (Delivered):', e); }
                    }, 50000);
                } catch (e) {
                    console.error('Failed to setup demo auto-advance for order', e);
                }
            }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get user orders - UNCHANGED
router.get("/", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).populate("orderItems.product");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single order - UNCHANGED (It already returns the full order, including the new fields)
router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    }).populate("orderItems.product");
    
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    
    res.json(order); // Returns the full order, now with paymentMode/Way
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Attempt to infer product name(s) for an order that has no orderItems saved.
router.get('/:id/infer', protect, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (order.orderItems && order.orderItems.length > 0) return res.json({ inferred: null });

        // Best-effort inference: try to match a single product with price == totalAmount
        const total = order.totalAmount || order.finalAmount || 0;
        if (!total) return res.json({ inferred: null });

        const products = await Product.find();
        // Try direct single-item match
        let match = products.find(p => Number(p.price) === Number(total));
        if (match) return res.json({ inferred: match.name });

        // Try quantity matches (2..10)
        for (let q = 2; q <= 10; q++){
            match = products.find(p => Number(p.price) * q === Number(total));
            if (match) return res.json({ inferred: `${match.name} (x${q})` });
        }

        // No match found
        return res.json({ inferred: null });
    } catch (err) {
        console.error('Infer items error', err);
        res.status(500).json({ message: 'Failed to infer items' });
    }
});

export default router;

// Admin: get current admin's bakery info (for frontend to auto-populate and enforce UI constraints)
router.get('/admin/me', protect, isAdmin, async (req, res) => {
    try {
        const adminUser = await User.findById(req.user.id).populate('bakery');
        if (!adminUser) return res.status(404).json({ message: 'Admin user not found' });
        if (!adminUser.bakery) return res.status(400).json({ message: 'Admin not assigned to a bakery' });
        res.json({ bakery: adminUser.bakery, adminName: adminUser.name });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Admin: get dashboard stats scoped to the admin's bakery
router.get('/admin/stats', protect, isAdmin, async (req, res) => {
    try {
        const adminUser = await User.findById(req.user.id || req.user._id);
        if (!adminUser) return res.status(404).json({ message: 'Admin user not found' });
        
        // If admin doesn't have a bakery assigned yet, return empty stats
        if (!adminUser.bakery) {
            console.log('ℹ️ Admin not yet assigned to a bakery:', req.user.id || req.user._id);
            return res.json({ bakeries: 0, products: 0, orders: 0, revenue: 0 });
        }

        const bakeryId = String(adminUser.bakery);
        console.log('📊 Stats request for admin:', req.user.id || req.user._id, 'bakery:', bakeryId);

        // Count products for this bakery
        const productsCount = await Product.countDocuments({ bakery: bakeryId });
        console.log('🍰 Products count:', productsCount);

        // Find orders that include products from this bakery
        const allOrders = await Order.find().populate('orderItems.product');
        const bakeryOrders = allOrders.filter(o => o.orderItems && o.orderItems.some(it => it.product && String(it.product.bakery) === bakeryId));
        const ordersCount = bakeryOrders.length;
        const revenue = bakeryOrders.reduce((sum, o) => sum + (o.finalAmount || o.totalAmount || 0), 0);

        console.log('📦 Orders:', ordersCount, '💰 Revenue:', revenue);

        // For admin view, bakeries count is 1 (their bakery)
        res.json({ bakeries: 1, products: productsCount, orders: ordersCount, revenue });
    } catch (err) {
        console.error('❌ Error fetching stats:', err);
        res.status(500).json({ message: err.message });
    }
});

// Admin: list all orders (scoped to admin's bakery only)
router.get('/admin/all', protect, isAdmin, async (req, res) => {
    try {
        // Fetch admin user to get their bakery
        const adminUser = await User.findById(req.user.id);
        if (!adminUser) return res.status(404).json({ message: 'Admin user not found' });
        if (!adminUser.bakery) return res.status(403).json({ message: 'Admin not assigned to a bakery' });
        
        const bakeryId = String(adminUser.bakery);
        let orders = await Order.find().sort({ createdAt: -1 }).populate('orderItems.product').populate('user', 'name email phone address');
        
        // Filter orders to only include those with products from this admin's bakery
        orders = orders.filter(o => o.orderItems && o.orderItems.some(it => it.product && String(it.product.bakery) === bakeryId));
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Admin: list orders for a specific bakery (admins can only fetch their own bakery's orders)
router.get('/admin/bakery/:id', protect, isAdmin, async (req, res) => {
    try {
        const requestedBakeryId = req.params.id;
        
        // Verify admin is assigned to this bakery
        const adminUser = await User.findById(req.user.id);
        if (!adminUser) return res.status(404).json({ message: 'Admin user not found' });
        if (!adminUser.bakery) return res.status(403).json({ message: 'Admin not assigned to a bakery' });
        
        // Enforce: admin can only access their own bakery's orders
        if (String(adminUser.bakery) !== String(requestedBakeryId)) {
            return res.status(403).json({ message: 'You can only view your own bakery orders' });
        }
        
        const bakeryId = String(requestedBakeryId);
        let orders = await Order.find().sort({ createdAt: -1 }).populate('orderItems.product').populate('user', 'name email phone address');
        
        // Filter orders where at least one orderItem.product.bakery matches bakeryId
        const filtered = orders.filter(o => o.orderItems && o.orderItems.some(it => it.product && String(it.product.bakery) === bakeryId));
        res.json(filtered);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Admin: update order status / details (admins can only update orders from their bakery)
router.put('/admin/:id', protect, isAdmin, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        
        // Verify admin's bakery has products in this order
        const adminUser = await User.findById(req.user.id);
        if (!adminUser || !adminUser.bakery) return res.status(403).json({ message: 'Admin not assigned to a bakery' });
        
        const adminBakeryId = String(adminUser.bakery);
        const hasAccess = order.orderItems && order.orderItems.some(it => 
            it.product && String(it.product.bakery) === adminBakeryId
        );
        
        if (!hasAccess) {
            return res.status(403).json({ message: 'You can only update orders from your bakery' });
        }
        
        const newStatus = req.body.status || order.status;
        order.status = newStatus;
        order.paymentStatus = req.body.paymentStatus || order.paymentStatus;
        
        // Cascade status to all items when order reaches Delivered, Rejected, or Confirmed
        if (newStatus && (newStatus.toLowerCase() === 'delivered' || newStatus.toLowerCase() === 'rejected' || newStatus.toLowerCase() === 'confirmed')) {
            order.orderItems.forEach(item => {
                item.status = newStatus;
            });
        }
        
        await order.save();
        
        // If order was accepted, schedule auto-advance progression
        if (newStatus.toLowerCase() === 'accepted') {
            const orderId = order._id;
            console.log('Order accepted, scheduling auto-advance for:', orderId);
            
            // Confirmed after 5s
            setTimeout(async () => {
                try {
                    await Order.findByIdAndUpdate(orderId, { status: 'Confirmed' });
                    console.log('Order', orderId, 'auto-advanced to Confirmed');
                } catch (e) { console.error('Auto-advance error (Confirmed):', e); }
            }, 5000);
            
            // Preparing after 15s
            setTimeout(async () => {
                try {
                    await Order.findByIdAndUpdate(orderId, { status: 'Preparing' });
                    console.log('Order', orderId, 'auto-advanced to Preparing');
                } catch (e) { console.error('Auto-advance error (Preparing):', e); }
            }, 15000);
            
            // Out for Delivery after 30s
            setTimeout(async () => {
                try {
                    await Order.findByIdAndUpdate(orderId, { status: 'Out for Delivery' });
                    console.log('Order', orderId, 'auto-advanced to Out for Delivery');
                } catch (e) { console.error('Auto-advance error (Out for Delivery):', e); }
            }, 30000);
            
            // Delivered after 50s
            setTimeout(async () => {
                try {
                    const o = await Order.findById(orderId);
                    if (!o) return;
                    o.status = 'Delivered';
                    if (o.paymentMethod === 'cash') {
                        o.paymentStatus = 'Paid';
                    }
                    // Cascade status to all items when order reaches Delivered
                    o.orderItems.forEach(item => {
                        item.status = 'Delivered';
                    });
                    await o.save();
                    console.log('Order', orderId, 'auto-advanced to Delivered');
                } catch (e) { console.error('Auto-advance error (Delivered):', e); }
            }, 50000);
        }
        
        res.json(order);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Admin: update a single order item status (accept/reject)
router.put('/admin/:orderId/items/:itemId', protect, isAdmin, async (req, res) => {
    try {
        const { orderId, itemId } = req.params;
        const { status } = req.body; // 'Accepted' or 'Rejected'
        const order = await Order.findById(orderId).populate('orderItems.product');
        if (!order) return res.status(404).json({ message: 'Order not found' });

        const item = order.orderItems.id(itemId);
        if (!item) return res.status(404).json({ message: 'Order item not found' });
        // If admin has bakery scoping, ensure this admin can modify this item
        try {
            const adminUser = await User.findById(req.user.id);
            if (adminUser && adminUser.bakery && item.product && String(item.product.bakery) !== String(adminUser.bakery)) {
                return res.status(403).json({ message: 'Not authorized to modify items for this bakery' });
            }
        } catch (e) { console.error('Failed to validate admin bakery scoping', e); }

        item.status = status || item.status;
        await order.save();

        // Notify the customer that an item was accepted/rejected
        try {
            if (order.user) {
                await User.findByIdAndUpdate(order.user, { $push: { notifications: { message: `Your order ${order._id}: item "${item.name || (item.product && item.product.name) || 'Product'}" was ${item.status}.` } } });
            }
        } catch (notifyErr) {
            console.error('Failed to send notification to user', notifyErr);
        }

        res.json(order);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});
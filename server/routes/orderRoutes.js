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
                    // Delivered after 50s — mark payment Paid for COD
                    setTimeout(async () => {
                        try {
                            const o = await Order.findById(orderId);
                            if (!o) return;
                            o.status = 'Delivered';
                            if (o.paymentMethod === 'cash') {
                                o.paymentStatus = 'Paid';
                            }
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

// Admin: list all orders
router.get('/admin/all', protect, isAdmin, async (req, res) => {
    try {
        let orders = await Order.find().sort({ createdAt: -1 }).populate('orderItems.product');
        // If admin has a bakery assigned (stored on their user doc), filter orders
        try {
            const adminUser = await User.findById(req.user.id);
            if (adminUser && adminUser.bakery) {
                const bakeryId = String(adminUser.bakery);
                orders = orders.filter(o => o.orderItems && o.orderItems.some(it => it.product && String(it.product.bakery) === bakeryId));
            }
        } catch (e) {
            console.error('Failed to fetch admin user for bakery scoping', e);
        }
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Admin: list orders for a specific bakery (orders that include products belonging to the bakery)
router.get('/admin/bakery/:id', protect, isAdmin, async (req, res) => {
    try {
        const bakeryId = req.params.id;
        const orders = await Order.find().sort({ createdAt: -1 }).populate('orderItems.product');
        // Filter orders where at least one orderItem.product.bakery matches bakeryId
        const filtered = orders.filter(o => o.orderItems && o.orderItems.some(it => it.product && String(it.product.bakery) === String(bakeryId)));
        res.json(filtered);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Admin: update order status / details
router.put('/admin/:id', protect, isAdmin, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        order.status = req.body.status || order.status;
        order.paymentStatus = req.body.paymentStatus || order.paymentStatus;
        await order.save();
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
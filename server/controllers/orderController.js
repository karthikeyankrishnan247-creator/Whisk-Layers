import Order from "../models/Order.js";
import Cart from "../models/Cart.js";

// Create Order - UPDATED
export const createOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { address, paymentMode, paymentWay, finalAmount } = req.body;
    
    // Get all cart items for this user
    const cartDocs = await Cart.find({ user: userId }).populate('product');
    if (!cartDocs || cartDocs.length === 0) {
      return res.status(400).json({ message: "Cart empty" });
    }

    // Map cart items to order items with proper product references
    const orderItems = cartDocs.map(cartItem => ({
      product: cartItem.product?._id || cartItem.product || null,
      name: cartItem.product?.name || null,
      unitPrice: cartItem.product?.price || cartItem.price || 0,
      quantity: cartItem.quantity || 1,
      customization: cartItem.customization || '',
      price: (cartItem.product?.price || cartItem.price || 0) * (cartItem.quantity || 1)
    }));

    const total = orderItems.reduce((s, it) => s + (it.price || 0), 0);

    const order = new Order({
      user: userId,
      orderItems,
      totalAmount: total,
      address,
      status: "Placed",
      paymentStatus: "Paid",
      paymentMode: paymentMode || 'cash',
      paymentWay: paymentWay || 'Exact Change',
      finalAmount: finalAmount || total
    });

    await order.save();
    
    // Clear carts for this user
    try { 
      await Cart.deleteMany({ user: userId }); 
    } catch(e){ 
      console.error("Failed to clear cart:", e);
    }
    
    // Return populated order
    const populatedOrder = await Order.findById(order._id).populate('orderItems.product');
    res.status(201).json({ order: populatedOrder });
  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({ message: "Failed to create order" });
  }
};// Get Orders - UNCHANGED
export const getOrders = async (req, res) => {
  try {
    const userId = req.user.id;
        const orders = await Order.find({ user: userId }).sort({ createdAt: -1 }).populate('orderItems.product');
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

// Get Single Order - UNCHANGED (It finds by ID, which implicitly returns the full object)
export const getOrder = async (req, res) => {
  try {
        const order = await Order.findById(req.params.id).populate('orderItems.product');
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.user.toString() !== req.user.id) return res.status(403).json({ message: "Not authorized" });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch order" });
  }
};
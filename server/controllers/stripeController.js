import Stripe from 'stripe';
import dotenv from 'dotenv';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';

dotenv.config();
// Clean STRIPE key (remove accidental surrounding quotes) and initialize Stripe client.
const rawKey = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_KEY = rawKey.replace(/^'+|'+$/g, '').trim();
let stripe = null;
if (STRIPE_KEY) {
  try {
    stripe = new Stripe(STRIPE_KEY);
  } catch (e) {
    console.error('Stripe init error:', e);
  }
} else {
  console.warn('STRIPE_SECRET_KEY not set or empty. Stripe will run in DEV fallback mode.');
}

// In-memory store for development-mode sessions when Stripe is not configured.
// Keyed by a session id we generate (dev_session_<ts>). Values store items/amount/userId/metadata
const devSessions = {};

export const createCheckoutSession = async (req, res) => {
  try {
    const { items = [], amount, successUrl, cancelUrl, paymentMethod = 'card' } = req.body;

    // Build line items for Stripe
    const line_items = (items.length ? items : [{ name: 'Order', amount: amount || 0, quantity: 1 }]).map(i => ({
      price_data: {
        currency: 'inr',
        product_data: { name: i.name || 'Order' },
        unit_amount: Math.round((i.amount || amount || 0) * 100)
      },
      quantity: i.quantity || 1
    }));
    // Determine payment_method_types. Only use types Stripe accepts for your account.
    // The list of valid values depends on Stripe and your account setup. To avoid sending
    // invalid types (which causes the error you saw), we will not inject unknown types.
    // Instead, record the user's requested method in session metadata and let confirm
    // use that to set paymentMode/paymentWay on our Order record.
  const payment_method_types = ['card']; // keep card by default

    const metadata = {};
    if (paymentMethod && String(paymentMethod).toLowerCase() === 'upi') {
      // Don't add an unsupported payment_method_types value; store intent in metadata
      metadata.requestedPaymentMethod = 'upi';
    }

    // If user is authenticated, attach their id so confirm can validate/attribute order
    if (req.user && (req.user._id || req.user.id)) {
      metadata.userId = String(req.user._id || req.user.id);
    }

    // If Stripe is configured, create a real Checkout session. Otherwise create a dev session that simulates Checkout.
    if (stripe) {
      const session = await stripe.checkout.sessions.create({
        payment_method_types,
        line_items,
        mode: 'payment',
        success_url: successUrl || `${req.protocol}://${req.get('host')}/stripe-result?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl || `${req.protocol}://${req.get('host')}/cart`,
        metadata
      });
      res.json({ url: session.url, id: session.id });
      return;
    }

    // DEV fallback: create an in-memory session and return a local redirect URL that mimics Stripe Checkout
    const devId = `dev_session_${Date.now()}_${Math.random().toString(36).substring(2,8)}`;
    devSessions[devId] = { items, amount, metadata, createdAt: Date.now() };
    const devUrl = `${req.protocol}://${req.get('host')}/stripe-result?session_id=${devId}`;
    res.json({ url: devUrl, id: devId });
  } catch (err) {
    console.error('Stripe create session error', err);
    res.status(500).json({ message: err.message || 'Failed to create stripe session' });
  }
};

export const confirmStripeSession = async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ message: 'sessionId required' });

    // If running in DEV fallback and sessionId is a dev session, use stored data
    let session = null;
    let isDev = false;
    if (!stripe && devSessions[sessionId]) {
      isDev = true;
      session = { id: sessionId, metadata: devSessions[sessionId].metadata, amount_total: (devSessions[sessionId].amount || 0) * 100, payment_status: 'paid', payment_method_types: ['card'] };
    } else if (stripe) {
      session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] });
      if (!session) return res.status(404).json({ message: 'Session not found' });
      if (session.payment_status !== 'paid') return res.status(400).json({ message: 'Payment not completed' });
    } else {
      return res.status(500).json({ message: 'Stripe not configured and session not found' });
    }

    // Build order from cart items for the logged-in user
  const userId = req.user?._id || req.user?.id || session.metadata?.userId;
  const cartItems = await Cart.find({ user: userId }).populate('product');
    let order = null;
    const cartHasItems = cartItems && cartItems.length > 0;
  if (cartHasItems) {
      const validItems = cartItems.filter(c => c.product);
      const orderItems = validItems.map(c => ({ product: c.product._id, quantity: c.quantity, customization: c.customization, price: c.product.price * c.quantity }));
      const totalAmount = orderItems.reduce((s, it) => s + it.price, 0);
      order = await Order.create({
        user: userId,
        orderItems,
        totalAmount,
        status: 'Placed',
        paymentMethod: 'online',
        paymentStatus: 'Paid',
        // Prefer metadata.requestedPaymentMethod if present (e.g., 'upi'), else fall back to payment_method_types
        paymentMode: session.metadata?.requestedPaymentMethod || (session.payment_method_types ? session.payment_method_types[0] : 'card'),
        paymentWay: session.metadata?.requestedPaymentMethod || (session.payment_method_types ? session.payment_method_types[0] : 'card'),
        finalAmount: session.amount_total ? session.amount_total / 100 : totalAmount
      });
      console.log('Order created from cart during Stripe confirm:', order._id);
    } else {
      // Cart empty (maybe cleared before redirect). Create a minimal order from Stripe session data
      const amt = session.amount_total ? session.amount_total / 100 : 0;
      // If this is a dev session, we may have stored the original items in devSessions so include them in the order
      let orderItemsFromSession = [];
      if (isDev && devSessions[sessionId] && Array.isArray(devSessions[sessionId].items) && devSessions[sessionId].items.length) {
        // include name/unitPrice so UI can render product info for dev sessions
        orderItemsFromSession = devSessions[sessionId].items.map(i => ({
          product: null,
          name: i.name || (i.productName || 'Product'),
          unitPrice: Number(i.amount || 0),
          quantity: i.quantity || 1,
          customization: i.customization || '',
          price: Number(i.amount || amt) * (i.quantity || 1)
        }));
      }
      order = await Order.create({
        user: userId,
        orderItems: orderItemsFromSession,
        totalAmount: amt,
        status: 'Placed',
        paymentMethod: 'online',
        paymentStatus: 'Paid',
        paymentMode: session.metadata?.requestedPaymentMethod || (session.payment_method_types ? session.payment_method_types[0] : 'card'),
        paymentWay: session.metadata?.requestedPaymentMethod || (session.payment_method_types ? session.payment_method_types[0] : 'card'),
        finalAmount: amt
      });
      console.log('Order created from Stripe session (cart empty):', order._id, 'amount:', amt);
    }

    await Cart.deleteMany({ user: userId });

    // If demo requested, schedule auto-advance of this order (same behavior as orderRoutes demo)
    const enableDemo = req.body?.demo === true || String(process.env.AUTO_ADVANCE).toLowerCase() === 'true';
    if (enableDemo) {
      try {
        const orderId = order._id;
        // Confirm after 5s
        setTimeout(async () => {
          try { await Order.findByIdAndUpdate(orderId, { status: 'Confirmed' }); } catch (e) { console.error('Demo advance error (Confirmed):', e); }
        }, 5000);
        // Preparing after 15s
        setTimeout(async () => {
          try { await Order.findByIdAndUpdate(orderId, { status: 'Preparing' }); } catch (e) { console.error('Demo advance error (Preparing):', e); }
        }, 15000);
        // Out for delivery after 30s
        setTimeout(async () => {
          try { await Order.findByIdAndUpdate(orderId, { status: 'Out for Delivery' }); } catch (e) { console.error('Demo advance error (Out for Delivery):', e); }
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
          } catch (e) { console.error('Demo advance error (Delivered):', e); }
        }, 50000);
      } catch (e) {
        console.error('Failed to setup demo auto-advance for stripe-confirm order', e);
      }
    }

    res.json({ order });
  } catch (err) {
    console.error('Stripe confirm error', err);
    res.status(500).json({ message: 'Failed to confirm stripe session' });
  }
};

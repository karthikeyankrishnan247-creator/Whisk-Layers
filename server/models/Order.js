import mongoose from "mongoose";

const OrderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
	quantity: { type: Number, default: 1 },
	customization: String,
	price: Number,
	// Optional display fields for virtual/dev orders or denormalized data
	name: { type: String },
	unitPrice: { type: Number },
	// Per-item status for accept/reject flows
	status: { type: String, enum: ['Pending','Accepted','Rejected'], default: 'Pending' }
});

const OrderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  orderItems: [OrderItemSchema],
  totalAmount: Number, // Existing field for order subtotal
  address: String,
  status: { type: String, default: "Pending" },
  // Existing payment fields
  paymentMethod: { type: String, enum: ['cash', 'online'], default: 'cash' },
  paymentStatus: { type: String, enum: ['Paid', 'Pending'], default: 'Pending' },
  onlineType: { type: String, enum: ['card', 'upi', null], default: null },

  // 🆕 NEW FIELDS ADDED FOR DETAILED PAYMENT PROCESS
  paymentMode: { type: String, default: 'cash' }, // e.g., Card, UPI, Cash On Delivery
  paymentWay: { type: String, default: 'Exact Change' }, // e.g., Visa, GPay, Exact Change
  finalAmount: { type: Number, default: 0 } // The actual amount paid (matches client side name)
}, { timestamps: true });

export default mongoose.model("Order", OrderSchema);
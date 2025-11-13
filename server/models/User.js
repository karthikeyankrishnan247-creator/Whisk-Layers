// server/models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: String,
  role: { type: String, enum: ['user','admin'], default: 'user' },
  // If this user is an admin, optionally associate them with a Bakery
  bakery: { type: mongoose.Schema.Types.ObjectId, ref: 'Bakery', default: null },
  // Simple in-app notifications stored on the user for demo purposes
  notifications: [
    {
      message: String,
      read: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

export default mongoose.model("User", UserSchema);

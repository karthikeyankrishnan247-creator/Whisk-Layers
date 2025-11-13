import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';

dotenv.config();
const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/whisk';
const id = process.argv[2];
if (!id) {
  console.error('Usage: node inspectOrder.js <orderId>');
  process.exit(1);
}

async function run(){
  await mongoose.connect(MONGO);
  const o = await Order.findById(id).populate('orderItems.product').lean();
  const carts = await Cart.find({ user: o.user }).populate('product').lean();
  console.log('\n-- Cart items for user --');
  console.log(JSON.stringify(carts, null, 2));
  console.log(JSON.stringify(o, null, 2));
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });

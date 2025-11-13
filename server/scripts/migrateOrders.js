import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

dotenv.config();

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/whisk';

async function run(){
  await mongoose.connect(MONGO);
  console.log('Connected to DB');
  const orders = await Order.find().populate('orderItems.product');
  console.log('Found', orders.length, 'orders');
  let changed = 0;
  for (const o of orders){
    let modified = false;
    if ((o.orderItems && o.orderItems.length > 0)){
      // ensure each item has name and unitPrice and quantity
      for (const it of o.orderItems){
        if ((!it.name || !it.unitPrice) && it.product){
          it.name = it.name || it.product.name;
          it.unitPrice = it.unitPrice || (it.product.price || 0);
          it.quantity = it.quantity || it.qty || 1;
          modified = true;
        }
      }
    } else if (o.items && o.items.length > 0){
      // legacy shape 'items' -> convert
      o.orderItems = o.items.map(i => ({
        product: i.product || null,
        name: i.name || (i.product && i.product.name) || null,
        unitPrice: i.unitPrice || i.price || (i.product && i.product.price) || 0,
        quantity: i.quantity || i.qty || 1,
        customization: i.customization || i.custom || '',
        price: (i.price) || ((i.product && i.product.price) || 0) * (i.quantity || i.qty || 1)
      }));
      o.items = undefined;
      modified = true;
    }
    if (modified){
      await o.save();
      changed++;
      console.log('Migrated order', o._id);
    }
  }
  console.log('Migration complete. Orders changed:', changed);
  process.exit(0);
}

run().catch(err => { console.error(err); process.exit(1); });

import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { Batch } from "./modules/batch/batch.model.js";
import { Crop } from "./modules/crop/crop.model.js";
import { Order } from "./modules/order/order.model.js";
import { Payment } from "./modules/payment/payment.model.js";
import { User } from "./modules/user/user.model.js";

// name, category, season, district, price
const items = [
  ["Himsagar Mango", "Fruit", "May to July", "Rajshahi", 120],
  ["Bombai Lychee", "Fruit", "May to June", "Dinajpur", 250],
  ["Chinigura Rice", "Rice & Grain", "November to January", "Dinajpur", 140],
  ["Sundarbans Honey", "Honey & Dairy", "April to June", "Khulna", 900],
  ["Padma Hilsa", "Fish", "July to October", "Chandpur", 1400],
  ["Red Potato", "Vegetable", "January to March", "Munshiganj", 40],
  ["Bogura Green Chili", "Spice", "Year round", "Bogura", 100],
  ["Amrapali Mango", "Fruit", "June to August", "Naogaon", 110],
] as const;

// পরে ImgBB-এর আসল ছবির link বসাও
const picture = (name: string) => `https://placehold.co/800x600/15803d/white.png?text=${encodeURIComponent(name)}`;

async function seed() {
  await connectDB();

  if (await Order.exists({ tranId: /^SEED/ })) {
    console.log("Already seeded");
    return;
  }

  const [op1, op2, buyer, admin] = await Promise.all(
    ["operator1", "operator2", "buyer", "admin"].map((n) => User.findOne({ email: `${n}@krishihaat.com` }))
  );
  if (!op1 || !op2 || !buyer || !admin) throw new Error("Register the four accounts first");

  await User.updateOne({ _id: admin._id }, { role: "admin" });
  await User.updateMany({ _id: { $in: [op1._id, op2._id] } }, { isVerified: true });

  for (let i = 0; i < 12; i++) {
    const [name, category, season, district, price] = items[i % items.length];
    const operator = i % 2 === 0 ? op1 : op2;
    const crop = await Crop.findOneAndUpdate(
      { name },
      { $setOnInsert: { name, category, season, image: picture(name), description: `Fresh ${name} from ${district}.` } },
      { upsert: true, new: true }
    );

    const status = i === 8 ? "dispatched" : i === 9 ? "delivered" : "open";
    const totalKg = 200;
    const soldKg = i >= 10 ? totalKg : i % 3 === 0 || i >= 8 ? 20 : 0;
    const days = status === "open" ? 20 + i * 5 : -5;
    const harvestDate = new Date(Date.now() + days * 86400000);

    const batch = await Batch.create({
      cropId: crop!._id, cropName: name, category, district, harvestDate, status,
      title: `${district} ${name}, batch ${i + 1}`,
      description: `Carefully grown ${name}, sorted and packed at the farm.`,
      image: picture(name),
      totalKg, availableKg: totalKg - soldKg,
      pricePerKg: price, minOrderKg: 5, deliveryCharge: 80,
      operatorName: String(operator.name), operatorEmail: String(operator.email),
      farmName: String(operator.farmName),
    });

    if (!soldKg) continue;
    const order = await Order.create({
      batchId: batch._id, batchTitle: batch.title, cropName: name, image: batch.image, harvestDate,
      operatorEmail: batch.operatorEmail, farmName: batch.farmName,
      buyerName: String(buyer.name), buyerEmail: String(buyer.email), buyerPhone: "01700000000",
      deliveryAddress: "Road 5, Dhanmondi", deliveryDistrict: "Dhaka",
      quantityKg: soldKg, pricePerKg: price, deliveryCharge: 80,
      totalAmount: soldKg * price + 80,
      status: status === "open" ? "confirmed" : status,
      paymentStatus: "paid", tranId: `SEED${i}`,
    });
    await Payment.create({
      orderId: order._id, batchId: batch._id, tranId: order.tranId, valId: `SEEDVAL${i}`,
      amount: order.totalAmount, status: "VALID", cardType: "bKash",
      buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: name,
    });
  }
  console.log("Seed complete");
}

seed()
  .catch(console.error)
  .finally(() => mongoose.disconnect());
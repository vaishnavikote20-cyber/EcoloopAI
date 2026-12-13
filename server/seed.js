require('dotenv').config();
const mongoose = require('mongoose');
const Item = require('./models/Item');
const User = require('./models/User');

const SAMPLE_ITEMS = [
  {
    title: 'Engineering Mathematics Vol. 1 & 2',
    category: 'Books',
    description: 'B.E. first year maths textbooks in excellent condition. Solved examples and practice problems included.',
    price: 250,
    condition: 'Like New',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80',
    sellerUID: 'dev-user-001',
    sellerName: 'Rohan M.',
    sellerEmail: 'rohan@college.edu',
    status: 'available',
  },
  {
    title: 'Scientific Calculator Casio FX-991ES',
    category: 'Electronics',
    description: 'Full working condition. Ideal for engineering, maths and physics. Original box not available.',
    price: 400,
    condition: 'Good',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&q=80',
    sellerUID: 'dev-user-002',
    sellerName: 'Priya S.',
    sellerEmail: 'priya@college.edu',
    status: 'available',
  },
  {
    title: 'Chemistry Lab Coat (Size M)',
    category: 'Lab Equipment',
    description: 'White lab coat, used for one semester. Washed and in good condition. Size Medium.',
    price: 0,
    condition: 'Good',
    listingType: 'donate',
    imageURL: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80',
    sellerUID: 'dev-user-003',
    sellerName: 'Ananya R.',
    sellerEmail: 'ananya@college.edu',
    status: 'available',
  },
  {
    title: 'Dell Laptop Core i5 8th Gen',
    category: 'Electronics',
    description: '8GB RAM, 256GB SSD. Good for programming and everyday college use. Minor scratches on lid.',
    price: 18000,
    condition: 'Good',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',
    sellerUID: 'dev-user-004',
    sellerName: 'Karthik V.',
    sellerEmail: 'karthik@college.edu',
    status: 'available',
  },
  {
    title: 'Drawing Instruments Set',
    category: 'Stationery',
    description: 'Complete set including compass, divider, set squares and protractor. Used for one year.',
    price: 150,
    condition: 'Good',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1600267165477-6d4cc741b379?w=600&q=80',
    sellerUID: 'dev-user-005',
    sellerName: 'Meera J.',
    sellerEmail: 'meera@college.edu',
    status: 'available',
  },
  {
    title: 'Data Structures & Algorithms (CLRS)',
    category: 'Books',
    description: 'Cormen CLRS 3rd edition. Some pencil markings but otherwise in great condition. Open to exchange with Operating Systems books.',
    price: 0,
    condition: 'Fair',
    listingType: 'exchange',
    imageURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
    sellerUID: 'dev-user-006',
    sellerName: 'Suresh K.',
    sellerEmail: 'suresh@college.edu',
    status: 'available',
  },
  {
    title: 'USB-C Laptop Charger 65W',
    category: 'Electronics',
    description: 'Compatible with Dell, HP, Lenovo. Good working condition.',
    price: 300,
    condition: 'Fair',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&q=80',
    sellerUID: 'dev-user-007',
    sellerName: 'Divya P.',
    sellerEmail: 'divya@college.edu',
    status: 'available',
  },
  {
    title: 'Physics Practical Manual',
    category: 'Books',
    description: 'First year physics practical manual. Complete diagrams and clear handwriting.',
    price: 80,
    condition: 'Like New',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&q=80',
    sellerUID: 'dev-user-008',
    sellerName: 'Aditya L.',
    sellerEmail: 'aditya@college.edu',
    status: 'available',
  },
];

async function seed() {
  try {
    if (!process.env.MONGODB_URI) {
      console.error('❌ MONGODB_URI not found in environment.');
      process.exit(1);
    }
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected! Seeding initial marketplace data...');

    // Optionally clear existing items
    await Item.deleteMany({});
    console.log('Cleared existing items.');

    const createdItems = await Item.insertMany(SAMPLE_ITEMS);
    console.log(`✅ Successfully seeded ${createdItems.length} items into database!`);

    await mongoose.disconnect();
    console.log('Disconnected cleanly.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during database seed:', err.message);
    process.exit(1);
  }
}

seed();

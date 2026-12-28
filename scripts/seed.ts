import * as dotenv from 'dotenv';
import { randomUUID } from 'crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { RoomModel, ReviewModel, UserModel } from '../server/mongo';

dotenv.config();

async function main() {
  // Connect directly here to ensure the current process has an active connection
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI not defined in environment');
  }

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 60000,
    family: 4,
  });

  // The first admin. Sign-up can only create tenants and owners.
  const { ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PHONE && ADMIN_PASSWORD) {
    if (await UserModel.exists({ email: ADMIN_EMAIL })) {
      console.log('Admin already present');
    } else {
      await UserModel.create({
        id: randomUUID(),
        name: 'Admin',
        email: ADMIN_EMAIL,
        phone: ADMIN_PHONE,
        password: await bcrypt.hash(ADMIN_PASSWORD, 10),
        role: 'admin',
      });
      console.log('Admin added');
    }
  }

  const existingRooms = await RoomModel.countDocuments();
  console.log('Existing rooms count:', existingRooms);
  if (existingRooms === 0) {
    const rooms = [
      {
        title: 'Cozy Single Room near Central Station',
        description: 'A bright, cozy single room with attached bathroom and fast WiFi.',
        price: 8000,
        location: 'Central City',
        type: 'Single',
        gender: 'Any',
        amenities: ['WiFi', 'Meals Included', 'Laundry'],
        imageUrls: ['/generated_images/Budget_PG_room_14ed92e2.png'],
        available: true,
        rating: 4,
      },
      {
        title: 'Shared Deluxe Room with Balcony',
        description: 'Spacious shared room with balcony and great city views.',
        price: 6000,
        location: 'North Side',
        type: 'Shared',
        gender: 'Any',
        amenities: ['WiFi', 'Security', 'Gym'],
        imageUrls: ['/generated_images/Deluxe_room_with_balcony_c9668927.png'],
        available: true,
        rating: 5,
      },
    ];

    await RoomModel.insertMany(rooms.map((room) => ({ id: randomUUID(), ...room })));
    console.log('Seeded rooms');
  } else {
    console.log('Rooms already present, skipping seeding rooms.');
  }

  const existingReviews = await ReviewModel.countDocuments();
  console.log('Existing reviews count:', existingReviews);
  if (existingReviews === 0) {
    const someRoom = await RoomModel.findOne().lean().exec();
    if (someRoom) {
      const reviews = [
        {
          roomId: someRoom._id.toString(),
          userName: 'Priya',
          rating: 5,
          comment: 'Lovely stay, very clean and responsive host.',
          createdAt: new Date(),
        },
        {
          roomId: someRoom._id.toString(),
          userName: 'Rahul',
          rating: 4,
          comment: 'Good value for money.',
          createdAt: new Date(),
        },
      ];
      await ReviewModel.insertMany(reviews.map((review) => ({ id: randomUUID(), ...review })));
      console.log('Seeded reviews');
    } else {
      console.log('No room found to attach reviews to');
    }
  } else {
    console.log('Reviews already present, skipping seeding reviews.');
  }

  process.exit(0);
}

main().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});

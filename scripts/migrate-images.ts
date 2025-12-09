import * as dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectMongo, RoomModel } from '../server/mongo';

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI not defined in environment');
  }

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 60000,
    tls: true,
    family: 4,
  });

  console.log('Starting migration...');

  // Find all rooms that have imageUrl but not imageUrls
  const roomsToMigrate = await RoomModel.find({
    imageUrl: { $exists: true },
    imageUrls: { $exists: false }
  });

  console.log(`Found ${roomsToMigrate.length} rooms to migrate`);

  for (const room of roomsToMigrate) {
    const imageUrls = room.imageUrl ? [room.imageUrl] : [];
    await RoomModel.updateOne(
      { _id: room._id },
      {
        $set: { imageUrls },
        $unset: { imageUrl: 1 }
      }
    );
    console.log(`Migrated room: ${room.title}`);
  }

  // Now update all rooms to have proper imageUrls from the generated images
  const allRooms = await RoomModel.find({});
  const imageFiles = [
    '/generated_images/Budget_PG_room_14ed92e2.png',
    '/generated_images/Deluxe_room_with_balcony_c9668927.png',
    '/generated_images/Female_PG_accommodation_953dfab9.png',
    '/generated_images/Modern_PG_room_hero_3a2309d0.png',
    '/generated_images/Premium_private_room_d30f8d7a.png',
    '/generated_images/Shared_PG_room_149adea4.png'
  ];

  for (let i = 0; i < allRooms.length; i++) {
    const room = allRooms[i];
    const imageUrl = imageFiles[i % imageFiles.length];
    await RoomModel.updateOne(
      { _id: room._id },
      { $set: { imageUrls: [imageUrl] } }
    );
    console.log(`Updated room ${room.title} with image: ${imageUrl}`);
  }

  console.log('Migration completed');
  process.exit(0);
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

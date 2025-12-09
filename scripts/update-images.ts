import * as dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectMongo, RoomModel } from '../server/mongo';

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
    tls: true,
    family: 4,
  });

  console.log('Connected to MongoDB');

  // Update all room image URLs to remove "/attached_assets" prefix
  const result = await RoomModel.updateMany(
    { imageUrl: { $regex: '^/attached_assets/' } },
    [
      {
        $set: {
          imageUrl: {
            $replaceOne: {
              input: '$imageUrl',
              find: '/attached_assets',
              replacement: ''
            }
          }
        }
      }
    ]
  );

  console.log(`Updated ${result.modifiedCount} room image URLs`);

  process.exit(0);
}

main().catch((err) => {
  console.error('Update failed:', err);
  process.exit(1);
});

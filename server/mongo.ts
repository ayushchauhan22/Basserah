import mongoose from "mongoose";

const { MONGODB_URI } = process.env;

export async function connectMongo() {
  if (!MONGODB_URI) return;

  // Avoid multiple connections in development hot reload
  if (mongoose.connection.readyState === 1) return;

  try {
    // Use default driver TLS settings for Atlas; avoid forcing ssl:false which can break Atlas connections.
    await mongoose.connect(MONGODB_URI, {
      maxPoolSize: 10,
      // Give the driver more time to discover the Atlas topology in case of DNS/VPN delays
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 60000,
      // TLS is switched on by the address itself (mongodb+srv://), so a local MongoDB works too
      // Force IPv4 which can help when VPN/DNS returns IPv6 that isn't routable
      family: 4,
    });
    // connection successful
  } catch (err) {
    // keep the error visible for diagnostics — recommended to remove or lower verbosity in production
    // eslint-disable-next-line no-console
    console.error('Failed to connect to MongoDB:', err);
    throw err;
  }
}

// User schema used by storage when Mongo is enabled
export const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    email: { type: String, required: false, unique: true, sparse: true },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, required: true, enum: ['owner', 'tenant', 'admin'], default: 'tenant' },
    firebaseUid: { type: String, required: false, unique: true, sparse: true },
  },
  { timestamps: true }
);

// Room schema
export const roomSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    location: { type: String, required: true },
    type: { type: String, required: true },
    gender: { type: String, required: true, default: "Any" },
    amenities: { type: [String], required: true },
    imageUrls: { type: [String], required: true },
    available: { type: Boolean, required: true, default: true },
    rating: { type: Number, required: true, default: 5 },
  },
  { timestamps: true }
);

// Booking schema
export const bookingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, sparse: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    checkIn: { type: Date, required: true },
    checkOut: { type: Date, required: true },
    totalPrice: { type: Number, required: true },
    status: { type: String, required: true, default: "confirmed" },
  },
  { timestamps: true }
);

// Subscription schema
export const subscriptionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    plan: { type: String, required: true },
    price: { type: Number, required: true },
    status: { type: String, required: true, default: "active" },
    startDate: { type: Date, required: true, default: Date.now },
    endDate: { type: Date, required: true },
  },
  { timestamps: true }
);

// Review schema
export const reviewSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    roomId: { type: String, required: true },
    userName: { type: String, required: true },
    rating: { type: Number, required: true },
    comment: { type: String, required: true },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

// RoomRequest schema
export const roomRequestSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    location: { type: String, required: true },
    type: { type: String, required: true },
    gender: { type: String, required: true, default: "Any" },
    amenities: { type: [String], required: true },
    imageUrls: { type: [String], required: true },
    userId: { type: String, required: true },
    status: { type: String, required: true, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

// Uploaded photos, see images.ts
const imageSchema = new mongoose.Schema(
  {
    path: { type: String, required: true, unique: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true, index: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);
export const ImageModel = mongoose.models.Image || mongoose.model("Image", imageSchema);

// Override the default User model to use our schema
if (mongoose.models.User) {
  mongoose.deleteModel('User');
}
export const UserModel = mongoose.model("User", userSchema);

// Room schema (second declaration removed)
export const RoomModel = mongoose.models.Room || mongoose.model("Room", roomSchema);

// Booking schema (second declaration removed)
export const BookingModel = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

// Subscription schema (second declaration removed)
export const SubscriptionModel = mongoose.models.Subscription || mongoose.model("Subscription", subscriptionSchema);

// Review schema (second declaration removed)
export const ReviewModel = mongoose.models.Review || mongoose.model("Review", reviewSchema);

// RoomRequest schema (second declaration removed)
export const RoomRequestModel = mongoose.models.RoomRequest || mongoose.model("RoomRequest", roomRequestSchema);

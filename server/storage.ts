import {
  type User,
  type InsertUser,
  type Room,
  type InsertRoom,
  type Booking,
  type InsertBooking,
  type Subscription,
  type InsertSubscription,
  type Review,
  type InsertReview,
  type RoomRequest,
  type InsertRoomRequest,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { connectMongo, UserModel, RoomModel, BookingModel, SubscriptionModel, ReviewModel, RoomRequestModel } from "./mongo";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getRooms(): Promise<Room[]>;
  getRoom(id: string): Promise<Room | undefined>;
  searchRooms(filters: { location?: string; minPrice?: number; maxPrice?: number; gender?: string; amenities?: string[] }): Promise<Room[]>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoomAvailability(id: string, available: boolean): Promise<Room | undefined>;

  getBookings(userId: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;

  getSubscriptions(userId: string): Promise<Subscription[]>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;

  getReviews(roomId?: string): Promise<Review[]>;
  createReview(review: InsertReview): Promise<Review>;

  getRoomRequests(): Promise<RoomRequest[]>;
  getRoomRequest(id: string): Promise<RoomRequest | undefined>;
  createRoomRequest(roomRequest: InsertRoomRequest): Promise<RoomRequest>;
  updateRoomRequestStatus(id: string, status: 'accepted' | 'rejected'): Promise<RoomRequest | undefined>;
  deleteRoomRequest(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private rooms: Map<string, Room>;
  private bookings: Map<string, Booking>;
  private subscriptions: Map<string, Subscription>;
  private reviews: Map<string, Review>;
  private roomRequests: Map<string, RoomRequest>;

  constructor() {
    this.users = new Map();
    this.rooms = new Map();
    this.bookings = new Map();
    this.subscriptions = new Map();
    this.reviews = new Map();
    this.roomRequests = new Map();
    // Initialize Mongo if configured (non-blocking)
    void connectMongo().catch((err) => {
      console.warn("Failed to connect to MongoDB:", err.message || err);
    });
  }



  async getUser(id: string): Promise<User | undefined> {
    // If Mongo is configured, fetch from Mongo; otherwise use in-memory map
    if (process.env.MONGODB_URI) {
      const doc = await UserModel.findById(id).lean().exec();
      if (!doc) return undefined;
      const d = doc as any;
      return { id: d._id.toString(), email: d.email, phone: d.phone, name: d.name, password: d.password, role: d.role } as User;
    }

    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (process.env.MONGODB_URI) {
      const doc = await UserModel.findOne({ email }).lean().exec();
      if (!doc) return undefined;
      const d = doc as any;
      return { id: d._id.toString(), email: d.email, phone: d.phone, name: d.name, password: d.password, role: d.role } as User;
    }

    return Array.from(this.users.values()).find((user) => user.email === email);
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    if (process.env.MONGODB_URI) {
      const doc = await UserModel.findOne({ phone }).lean().exec();
      if (!doc) return undefined;
      const d = doc as any;
      return { id: d._id.toString(), email: d.email, phone: d.phone, name: d.name, password: d.password, role: d.role } as User;
    }

    return Array.from(this.users.values()).find((user) => user.phone === phone);
  }

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    if (process.env.MONGODB_URI) {
      const doc = await UserModel.findOne({ firebaseUid }).lean().exec();
      if (!doc) return undefined;
      const d = doc as any;
      return { id: d._id.toString(), email: d.email, phone: d.phone, name: d.name, password: d.password, role: d.role } as User;
    }

    return Array.from(this.users.values()).find((user) => (user as any).firebaseUid === firebaseUid);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // If Mongo is configured, persist user to MongoDB
    if (process.env.MONGODB_URI) {
      const id = randomUUID();
      const userData: any = { ...insertUser, id };
      // Only include email if it's provided and not null
      if (!userData.email || userData.email === null) {
        delete userData.email;
      }
      const doc = await UserModel.create(userData);
      const d = doc as any;
      return { id: d._id.toString(), email: d.email || null, phone: d.phone, name: d.name, password: d.password, role: d.role } as User;
    }

    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getRooms(): Promise<Room[]> {
    if (process.env.MONGODB_URI) {
      try {
        const docs = await RoomModel.find({}).lean().exec() as any[];
        if (!docs || docs.length === 0) {
          return [];
        }
        const mappedRooms = docs.map((d: any) => ({
          id: d._id.toString(),
          title: d.title,
          description: d.description,
          price: d.price,
          location: d.location,
          type: d.type,
          gender: d.gender,
          amenities: d.amenities,
          imageUrls: d.imageUrls,
          available: d.available,
          rating: d.rating,
        }));
        return mappedRooms;
      } catch (error) {
        console.error('[MongoDB] Error fetching rooms:', error);
        return [];
      }
    }
    return Array.from(this.rooms.values());
  }

  async getRoom(id: string): Promise<Room | undefined> {
    if (process.env.MONGODB_URI) {
      // Handle invalid IDs
      if (!id || id === 'undefined' || id === 'null') {
        return undefined;
      }
      try {
        // Try to find by _id first (MongoDB ObjectId)
        let d = await RoomModel.findById(id).lean().exec() as any;
        if (!d) {
          // If not found, try to find by custom id field
          d = await RoomModel.findOne({ id }).lean().exec() as any;
        }
        if (!d) return undefined;
        return {
          id: d._id.toString(),
          title: d.title,
          description: d.description,
          price: d.price,
          location: d.location,
          type: d.type,
          gender: d.gender,
          amenities: d.amenities,
          imageUrls: d.imageUrls,
          available: d.available,
          rating: d.rating,
        };
      } catch (error) {
        // Invalid ObjectId format or other error
        return undefined;
      }
    }
    return this.rooms.get(id);
  }

  async searchRooms(filters: { location?: string; minPrice?: number; maxPrice?: number; gender?: string; amenities?: string[] }): Promise<Room[]> {
    try {
      if (process.env.MONGODB_URI) {
        const query: any = {};
        if (filters.location) query.location = { $regex: filters.location, $options: 'i' };
        if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
          query.price = { $gte: filters.minPrice, $lte: filters.maxPrice };
        } else if (filters.minPrice !== undefined) {
          query.price = { $gte: filters.minPrice };
        } else if (filters.maxPrice !== undefined) {
          query.price = { $lte: filters.maxPrice };
        }
        if (filters.gender && filters.gender !== 'Any') query.gender = filters.gender;
        if (filters.amenities && filters.amenities.length > 0) {
          query.amenities = { $all: filters.amenities };
        }
        const docs = await RoomModel.find(query).lean().exec() as any[];
        return docs.map((d: any) => ({
          id: d._id.toString(),
          title: d.title,
          description: d.description,
          price: d.price,
          location: d.location,
          type: d.type,
          gender: d.gender,
          amenities: d.amenities,
          imageUrls: d.imageUrls,
          available: d.available,
          rating: d.rating,
        }));
      }
    } catch (error) {
      console.warn('MongoDB search failed, falling back to in-memory storage:', error);
    }

    let rooms = Array.from(this.rooms.values());
    if (filters.location) {
      rooms = rooms.filter(room => room.location.toLowerCase().includes(filters.location!.toLowerCase()));
    }
    if (filters.minPrice !== undefined && filters.maxPrice !== undefined) {
      rooms = rooms.filter(room => room.price >= filters.minPrice! && room.price <= filters.maxPrice!);
    } else if (filters.minPrice !== undefined) {
      rooms = rooms.filter(room => room.price >= filters.minPrice!);
    } else if (filters.maxPrice !== undefined) {
      rooms = rooms.filter(room => room.price <= filters.maxPrice!);
    }
    if (filters.gender && filters.gender !== 'Any') {
      rooms = rooms.filter(room => room.gender === filters.gender);
    }
    if (filters.amenities && filters.amenities.length > 0) {
      rooms = rooms.filter(room => filters.amenities!.some(amenity => room.amenities.includes(amenity)));
    }
    return rooms;
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    if (process.env.MONGODB_URI) {
      const id = randomUUID();
      const doc = await RoomModel.create({
        id,
        ...insertRoom,
        available: insertRoom.available ?? true,
        rating: insertRoom.rating ?? 5,
        gender: insertRoom.gender ?? "Any",
      }) as any;
      return {
        id: doc._id.toString(),
        title: doc.title,
        description: doc.description,
        price: doc.price,
        location: doc.location,
        type: doc.type,
        gender: doc.gender,
        amenities: doc.amenities,
        imageUrls: doc.imageUrls,
        available: doc.available,
        rating: doc.rating,
      };
    }
    const id = randomUUID();
    const room: Room = {
      ...insertRoom,
      id,
      available: insertRoom.available ?? true,
      rating: insertRoom.rating ?? 5,
      gender: insertRoom.gender ?? "Any",
    };
    this.rooms.set(id, room);
    return room;
  }

  async getBookings(userId: string): Promise<Booking[]> {
    if (process.env.MONGODB_URI) {
      // Find user by _id first, then by custom id field
      let userDoc = await UserModel.findById(userId).exec();
      if (!userDoc) {
        userDoc = await UserModel.findOne({ id: userId }).exec();
      }
      if (!userDoc) return [];

      const docs = await BookingModel.find({ userId: userDoc._id }).populate('userId', 'id').populate('roomId', 'id').lean().exec() as any[];
      return docs.map((d: any) => ({
        id: d._id.toString(),
        userId: d.userId.id,
        roomId: d.roomId.id,
        checkIn: d.checkIn,
        checkOut: d.checkOut,
        totalPrice: d.totalPrice,
        status: d.status,
        createdAt: d.createdAt,
      }));
    }
    return Array.from(this.bookings.values()).filter(
      (booking) => booking.userId === userId
    );
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    if (process.env.MONGODB_URI) {
      const d = await BookingModel.findById(id).lean().exec() as any;
      if (!d) return undefined;
      return {
        id: d._id.toString(),
        userId: d.userId.toString(),
        roomId: d.roomId.toString(),
        checkIn: d.checkIn,
        checkOut: d.checkOut,
        totalPrice: d.totalPrice,
        status: d.status,
        createdAt: d.createdAt,
      };
    }
    return this.bookings.get(id);
  }

  async createBooking(insertBooking: InsertBooking): Promise<Booking> {
    if (process.env.MONGODB_URI) {
      // Find user by _id first, then by custom id field
      let userDoc = await UserModel.findById(insertBooking.userId).exec();
      if (!userDoc) {
        userDoc = await UserModel.findOne({ id: insertBooking.userId }).exec();
      }
      if (!userDoc) {
        throw new Error("User not found");
      }

      // Find room by _id (ObjectId) first, then by custom id field
      let roomDoc = await RoomModel.findById(insertBooking.roomId).exec();
      if (!roomDoc) {
        roomDoc = await RoomModel.findOne({ id: insertBooking.roomId }).exec();
      }
      if (!roomDoc) {
        throw new Error("Room not found");
      }

      const doc = await BookingModel.create({
        id: randomUUID(),
        userId: userDoc._id,
        roomId: roomDoc._id,
        checkIn: insertBooking.checkIn,
        checkOut: insertBooking.checkOut,
        totalPrice: insertBooking.totalPrice,
        status: insertBooking.status ?? "confirmed",
      }) as any;

      // Mark room as unavailable after booking - only if booking creation succeeds
      await RoomModel.findByIdAndUpdate(roomDoc._id, { available: false });

      return {
        id: doc._id.toString(),
        userId: insertBooking.userId,
        roomId: insertBooking.roomId,
        checkIn: doc.checkIn,
        checkOut: doc.checkOut,
        totalPrice: doc.totalPrice,
        status: doc.status,
        createdAt: doc.createdAt,
      };
    }
    const id = randomUUID();
    const booking: Booking = {
      ...insertBooking,
      id,
      status: insertBooking.status ?? "confirmed",
      createdAt: new Date(),
    };
    this.bookings.set(id, booking);

    // Mark room as unavailable after booking
    await this.updateRoomAvailability(insertBooking.roomId, false);

    return booking;
  }

  async getSubscriptions(userId: string): Promise<Subscription[]> {
    if (process.env.MONGODB_URI) {
      const docs = await SubscriptionModel.find({ userId }).lean().exec() as any[];
      return docs.map((d: any) => ({
        id: d._id.toString(),
        userId: d.userId.toString(),
        plan: d.plan,
        price: d.price,
        status: d.status,
        startDate: d.startDate,
        endDate: d.endDate,
      }));
    }
    return Array.from(this.subscriptions.values()).filter(
      (sub) => sub.userId === userId
    );
  }

  async createSubscription(insertSubscription: InsertSubscription): Promise<Subscription> {
    if (process.env.MONGODB_URI) {
      const doc = await SubscriptionModel.create({
        ...insertSubscription,
        status: insertSubscription.status ?? "active",
        startDate: new Date(),
      }) as any;
  // console.log('[MongoDB] Subscription created:', doc);
      return {
        id: doc._id.toString(),
        userId: doc.userId.toString(),
        plan: doc.plan,
        price: doc.price,
        status: doc.status,
        startDate: doc.startDate,
        endDate: doc.endDate,
      };
    }
    const id = randomUUID();
    const subscription: Subscription = {
      ...insertSubscription,
      id,
      status: insertSubscription.status ?? "active",
      startDate: new Date(),
    };
    this.subscriptions.set(id, subscription);
    return subscription;
  }

  async getReviews(roomId?: string): Promise<Review[]> {
    if (process.env.MONGODB_URI) {
      const filter = roomId ? { roomId } : {};
      const docs = await ReviewModel.find(filter).lean().exec() as any[];
  // console.log('[MongoDB] Reviews fetched:', docs);
      return docs.map((d: any) => ({
        id: d._id.toString(),
        roomId: d.roomId.toString(),
        userName: d.userName,
        rating: d.rating,
        comment: d.comment,
        createdAt: d.createdAt,
      }));
    }
    const allReviews = Array.from(this.reviews.values());
    if (roomId) {
      return allReviews.filter((review) => review.roomId === roomId);
    }
    return allReviews;
  }

  async createReview(insertReview: InsertReview): Promise<Review> {
    if (process.env.MONGODB_URI) {
      const doc = await ReviewModel.create({
        ...insertReview,
        createdAt: new Date(),
      }) as any;
      return {
        id: doc._id.toString(),
        roomId: doc.roomId.toString(),
        userName: doc.userName,
        rating: doc.rating,
        comment: doc.comment,
        createdAt: doc.createdAt,
      };
    }
    const id = randomUUID();
    const review: Review = {
      ...insertReview,
      id,
      createdAt: new Date(),
    };
    this.reviews.set(id, review);
    return review;
  }

  async getRoomRequests(): Promise<RoomRequest[]> {
    if (process.env.MONGODB_URI) {
      const docs = await RoomRequestModel.find({}).lean().exec() as any[];
      return docs.map((d: any) => ({
        id: d._id.toString(),
        title: d.title,
        description: d.description,
        price: d.price,
        location: d.location,
        type: d.type,
        gender: d.gender,
        amenities: d.amenities,
        imageUrls: d.imageUrls,
        userId: d.userId.toString(),
        status: d.status,
        createdAt: d.createdAt,
      }));
    }
    return Array.from(this.roomRequests.values());
  }

  async getRoomRequest(id: string): Promise<RoomRequest | undefined> {
    if (process.env.MONGODB_URI) {
      const d = await RoomRequestModel.findById(id).lean().exec() as any;
      if (!d) return undefined;
      return {
        id: d._id.toString(),
        title: d.title,
        description: d.description,
        price: d.price,
        location: d.location,
        type: d.type,
        gender: d.gender,
        amenities: d.amenities,
        imageUrls: d.imageUrls,
        userId: d.userId.toString(),
        status: d.status,
        createdAt: d.createdAt,
      };
    }
    return this.roomRequests.get(id);
  }

  async createRoomRequest(insertRoomRequest: InsertRoomRequest): Promise<RoomRequest> {
    if (process.env.MONGODB_URI) {
      const id = randomUUID();
      const doc = await RoomRequestModel.create({
        ...insertRoomRequest,
        id,
        status: 'pending',
      }) as any;
      return {
        id: doc._id.toString(),
        title: doc.title,
        description: doc.description,
        price: doc.price,
        location: doc.location,
        type: doc.type,
        gender: doc.gender,
        amenities: doc.amenities,
        imageUrls: doc.imageUrls,
        userId: doc.userId.toString(),
        status: doc.status,
        createdAt: doc.createdAt,
      };
    }
    const id = randomUUID();
    const roomRequest: RoomRequest = {
      ...insertRoomRequest,
      id,
      status: 'pending',
      createdAt: new Date(),
    };
    this.roomRequests.set(id, roomRequest);
    return roomRequest;
  }

  async updateRoomRequestStatus(id: string, status: 'accepted' | 'rejected'): Promise<RoomRequest | undefined> {
    if (process.env.MONGODB_URI) {
      const doc = await RoomRequestModel.findByIdAndUpdate(
        id,
        { status },
        { new: true }
      ).lean().exec() as any;
      if (!doc) return undefined;
      return {
        id: doc._id.toString(),
        title: doc.title,
        description: doc.description,
        price: doc.price,
        location: doc.location,
        type: doc.type,
        gender: doc.gender,
        amenities: doc.amenities,
        imageUrls: doc.imageUrls,
        userId: doc.userId.toString(),
        status: doc.status,
        createdAt: doc.createdAt,
      };
    }
    const roomRequest = this.roomRequests.get(id);
    if (!roomRequest) return undefined;
    roomRequest.status = status;
    this.roomRequests.set(id, roomRequest);
    return roomRequest;
  }

  async deleteRoomRequest(id: string): Promise<boolean> {
    if (process.env.MONGODB_URI) {
      const result = await RoomRequestModel.findByIdAndDelete(id).exec();
      return !!result;
    }
    return this.roomRequests.delete(id);
  }

  async updateRoomAvailability(id: string, available: boolean): Promise<Room | undefined> {
    if (process.env.MONGODB_URI) {
      const updatedRoom = await RoomModel.findByIdAndUpdate(
        id,
        { available },
        { new: true }
      ).lean().exec() as any;
      if (!updatedRoom) return undefined;
      return {
        id: updatedRoom._id.toString(),
        title: updatedRoom.title,
        description: updatedRoom.description,
        price: updatedRoom.price,
        location: updatedRoom.location,
        type: updatedRoom.type,
        gender: updatedRoom.gender,
        amenities: updatedRoom.amenities,
        imageUrls: updatedRoom.imageUrls,
        available: updatedRoom.available,
        rating: updatedRoom.rating,
      };
    }
    const room = this.rooms.get(id);
    if (!room) return undefined;
    room.available = available;
    this.rooms.set(id, room);
    return room;
  }
}

export const storage = new MemStorage();

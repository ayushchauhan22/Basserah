import "dotenv/config";
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { randomInt, randomUUID } from "crypto";

import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { verifyFirebaseToken } from "./lib/firebase-admin";
import type { User } from "@shared/schema";
import { canSendMail, sendCode } from "./mail";
import { deleteImages, saveImages, serveImage } from "./images";

// Sign-ups waiting for the code that was sent by e-mail. They are lost on a restart, then people just start again.
type PendingSignup = {
  code: string;
  expires: number;
  sentAt: number;
  triesLeft: number;
  user: { name: string; email: string; phone: string; password: string; role: 'owner' | 'tenant' };
};
const pendingSignups = new Map<string, PendingSignup>();
const CODE_LIFETIME = 5 * 60 * 1000;
const RESEND_AFTER = 60 * 1000;
const MAX_PENDING = 50; // keeps strangers from using up the daily e-mail allowance

const newCode = () => randomInt(100000, 1000000).toString();

function removeExpiredSignups() {
  pendingSignups.forEach((signup, id) => {
    if (Date.now() > signup.expires) pendingSignups.delete(id);
  });
}

// Only these two can be chosen at sign-up. Admins are added with "npm run seed".
const signupRole = (role: unknown): 'owner' | 'tenant' => (role === 'owner' ? 'owner' : 'tenant');

const JWT_SECRET = process.env.SESSION_SECRET || process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("SESSION_SECRET or JWT_SECRET environment variable is required for authentication");
}

// What the browser gets after a sign-up or login. Never the password.
const publicUser = (user: User) => ({ id: user.id, email: user.email, phone: user.phone, name: user.name, role: user.role });
const loginResponse = (user: User) => ({
  token: jwt.sign({ userId: user.id }, JWT_SECRET as string, { expiresIn: "7d" }),
  user: publicUser(user),
});

const authMiddleware = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

const adminMiddleware = async (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = decoded.userId;

    // Check if user is admin
    const user = await storage.getUser(decoded.userId);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid token" });
  }
};

// Photos are checked and stored by saveImages. The website shrinks them first, so 2 MB is plenty.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const uploadImages = (req: any, res: any, next: any) =>
  upload.array('images', 6)(req, res, (error: any) => {
    if (!error) return next();
    const message = error.code === 'LIMIT_FILE_SIZE' ? "Each photo can be at most 2 MB" : "Please upload between 3 and 6 images";
    res.status(400).json({ message });
  });

export async function registerRoutes(app: Express): Promise<Server> {
  app.get(["/rooms/:id/:file", "/roomrequests/:id/:file"], serveImage);

  // Check and sync Firebase user with local database
  app.post("/api/auth/check-user", async (req, res) => {
    try {
      const { uid, email, phoneNumber, displayName } = req.body;

      // Verify Firebase token
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "No token provided" });
      }

      const token = authHeader.substring(7);
      const decodedToken = await verifyFirebaseToken(token);

      if (decodedToken.uid !== uid) {
        return res.status(401).json({ message: "Token does not match user" });
      }

      // Check if user exists in our database
      let user = await storage.getUserByFirebaseUid(uid);

      if (!user) {
        // Create user in our database
        const userData = {
          name: displayName || email?.split('@')[0] || 'User',
          email: email || undefined,
          phone: phoneNumber || '',
          password: '', // Firebase handles password
          role: 'tenant' as const,
          firebaseUid: uid,
        };

        user = await storage.createUser(userData);
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          name: user.name,
          role: user.role,
        },
      });
    } catch (error: any) {
      console.error('Error checking user:', error);
      res.status(500).json({ message: error.message || "Failed to check user" });
    }
  });

  // Who is logged in: lets the website keep a login after a reload
  app.get("/api/auth/me", authMiddleware, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(401).json({ message: "This account no longer exists" });
      }
      res.json(publicUser(user));
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to load the account" });
    }
  });

  app.get("/api/auth/signup-options", (_req, res) => {
    res.json({ emailCode: canSendMail() });
  });

  // Sign up. With a mail service the account is created after the e-mailed code, otherwise directly.
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      const { name, email, phone, password, role } = req.body;

      // Validate required fields
      if (!name || !phone || !password) {
        return res.status(400).json({ message: "Name, phone, and password are required" });
      }
      if ([name, phone, password, email || ""].some((value) => typeof value !== "string")) {
        return res.status(400).json({ message: "Invalid sign-up data" });
      }

      // Validate phone format (basic validation)
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      if (!phoneRegex.test(phone.replace(/\s+/g, ''))) {
        return res.status(400).json({ message: "Invalid phone number format" });
      }

      // Validate email if provided
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: "Invalid email format" });
      }
      if (!email && canSendMail()) {
        return res.status(400).json({ message: "Please enter your email, we send your code there" });
      }

      // Check if phone already exists
      const existingUserByPhone = await storage.getUserByPhone(phone);
      if (existingUserByPhone) {
        return res.status(400).json({ message: "Phone number already registered" });
      }

      // Check if email already exists (if provided)
      if (email) {
        const existingUserByEmail = await storage.getUserByEmail(email);
        if (existingUserByEmail) {
          return res.status(400).json({ message: "Email already registered" });
        }
      }

      const newUser = { name, email, phone, password: await bcrypt.hash(password, 10), role: signupRole(role) };

      if (!canSendMail()) {
        const user = await storage.createUser(newUser as any);
        return res.json(loginResponse(user));
      }

      removeExpiredSignups();
      const sameEmail = Array.from(pendingSignups.entries()).find(([, signup]) => signup.user.email === email);
      if (sameEmail && Date.now() - sameEmail[1].sentAt < RESEND_AFTER) {
        return res.status(429).json({ message: "We just sent a code to this email. Please wait a minute." });
      }
      if (pendingSignups.size >= MAX_PENDING) {
        return res.status(429).json({ message: "Too many people are signing up right now. Please try again in a few minutes." });
      }

      const sessionId = randomUUID();
      const code = newCode();
      const now = Date.now();
      if (sameEmail) pendingSignups.delete(sameEmail[0]);
      pendingSignups.set(sessionId, { code, expires: now + CODE_LIFETIME, sentAt: now, triesLeft: 5, user: newUser });
      try {
        await sendCode(email, code);
      } catch (error) {
        pendingSignups.delete(sessionId);
        throw error;
      }

      res.json({ sessionId, message: "Code sent" });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Sign-up failed" });
    }
  });

  // Check the code and create the account
  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const { sessionId, code } = req.body;
      const signup = pendingSignups.get(sessionId);

      if (!signup || Date.now() > signup.expires) {
        pendingSignups.delete(sessionId);
        return res.status(400).json({ message: "This code has expired. Please go back and ask for a new one." });
      }
      if (signup.code !== code) {
        signup.triesLeft -= 1;
        if (signup.triesLeft <= 0) {
          pendingSignups.delete(sessionId);
          return res.status(400).json({ message: "Too many wrong codes. Please go back and ask for a new one." });
        }
        return res.status(400).json({ message: "That code is not right. Please try again." });
      }

      pendingSignups.delete(sessionId);
      const user = await storage.createUser(signup.user as any);
      res.json(loginResponse(user));
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Verification failed" });
    }
  });

  // Send a new code
  app.post("/api/auth/resend-otp", async (req, res) => {
    try {
      const signup = pendingSignups.get(req.body.sessionId);
      if (!signup || Date.now() > signup.expires) {
        return res.status(400).json({ message: "This sign-up has expired. Please go back and start again." });
      }
      if (Date.now() - signup.sentAt < RESEND_AFTER) {
        return res.status(429).json({ message: "Please wait a minute before asking for another code." });
      }

      const code = newCode();
      const now = Date.now();
      Object.assign(signup, { code, expires: now + CODE_LIFETIME, sentAt: now });
      await sendCode(signup.user.email, code);
      res.json({ message: "Code sent" });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Failed to send the code" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { identifier, password } = req.body; // identifier can be email or phone

      if (!identifier || !password) {
        return res.status(400).json({ message: "Identifier and password are required" });
      }
      if (typeof identifier !== "string" || typeof password !== "string") {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Try to find user by email first, then by phone
      let user = await storage.getUserByEmail(identifier);
      if (!user) {
        user = await storage.getUserByPhone(identifier);
      }

      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      res.json(loginResponse(user));
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Login failed" });
    }
  });

  // Welcome endpoint with logging
  app.get("/api/welcome", (req, res) => {
    console.log(`Request received: ${req.method} ${req.path}`);
    res.json({ message: "Welcome to the Baseraa API Service!" });
  });

  app.get("/api/rooms", async (req, res) => {
    try {
      const rooms = await storage.getRooms();
      res.json(rooms);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch rooms" });
    }
  });

  app.get("/api/rooms/search", async (req, res) => {
    try {
      const filters = {
        location: req.query.location as string | undefined,
        minPrice: req.query.minPrice ? parseInt(req.query.minPrice as string) : undefined,
        maxPrice: req.query.maxPrice ? parseInt(req.query.maxPrice as string) : undefined,
        gender: req.query.gender as string | undefined,
        amenities: req.query.amenities ? (req.query.amenities as string).split(',') : undefined,
      };
      const rooms = await storage.searchRooms(filters);
      res.json(rooms);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to search rooms" });
    }
  });

  app.get("/api/rooms/:id", async (req, res) => {
    try {
      // Handle undefined or invalid IDs
      if (!req.params.id || req.params.id === 'undefined' || req.params.id === 'null') {
        return res.status(404).json({ message: "Room not found" });
      }
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }
      res.json(room);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch room" });
    }
  });

  app.get("/api/reviews", async (req, res) => {
    try {
      const roomId = req.query.roomId as string | undefined;
      const reviews = await storage.getReviews(roomId);
      res.json(reviews);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch reviews" });
    }
  });

  app.get("/api/bookings", authMiddleware, async (req: any, res) => {
    try {
      const bookings = await storage.getBookings(req.userId);
      
      const bookingsWithRooms = await Promise.all(
        bookings.map(async (booking) => {
          const room = await storage.getRoom(booking.roomId);
          return { ...booking, room };
        })
      );

      res.json(bookingsWithRooms);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch bookings" });
    }
  });

  app.post("/api/bookings", authMiddleware, async (req: any, res) => {
    try {
      const validatedData = {
        ...req.body,
        userId: req.userId,
      };

      const room = await storage.getRoom(validatedData.roomId);
      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }

      if (!room.available) {
        return res.status(400).json({ message: "Room is not available" });
      }

      const booking = await storage.createBooking(validatedData);
      res.json(booking);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Booking failed" });
    }
  });

  app.post("/api/subscriptions", authMiddleware, async (req: any, res) => {
    try {
      const validatedData = {
        ...req.body,
        userId: req.userId,
      };

      const subscription = await storage.createSubscription(validatedData);
      res.json(subscription);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Subscription failed" });
    }
  });

  // Owners send a room request instead, which an admin approves
  app.post("/api/rooms", adminMiddleware, uploadImages, async (req: any, res) => {
    try {
      const { title, description, price, location, type, gender, amenities } = req.body;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length < 3 || files.length > 6) {
        return res.status(400).json({ message: "Please upload between 3 and 6 images" });
      }

      const imageUrls = await saveImages("rooms", files);

      const roomData = {
        title,
        description,
        price: parseInt(price),
        location,
        type,
        gender: gender || "Any",
        amenities: JSON.parse(amenities),
        imageUrls,
        available: true,
        rating: 5,
      };

      const room = await storage.createRoom(roomData);
      res.json(room);
    } catch (error: any) {
      console.error('Error creating room:', error);
      res.status(error.status || 500).json({ message: error.message || "Failed to create room" });
    }
  });

  app.post("/api/roomrequests", authMiddleware, uploadImages, async (req: any, res) => {
    try {
      const { title, description, price, location, type, gender, amenities } = req.body;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length < 3 || files.length > 6) {
        return res.status(400).json({ message: "Please upload between 3 and 6 images" });
      }

      // Check if user already has a pending room request
      const existingRequests = await storage.getRoomRequests();
      const hasPendingRequest = existingRequests.some(request =>
        request.userId === req.userId && request.status === 'pending'
      );

      if (hasPendingRequest) {
        return res.status(400).json({ message: "You already have a pending room request. Please wait for it to be processed before submitting another one." });
      }

      const imageUrls = await saveImages("roomrequests", files);

      const roomRequestData = {
        title,
        description,
        price: parseInt(price),
        location,
        type,
        gender: gender || "Any",
        amenities: JSON.parse(amenities),
        imageUrls,
        userId: req.userId,
      };

      const roomRequest = await storage.createRoomRequest(roomRequestData);
      res.json(roomRequest);
    } catch (error: any) {
      console.error('Error creating room request:', error);
      res.status(error.status || 500).json({ message: error.message || "Failed to create room request" });
    }
  });

  // Admin routes
  app.get("/api/admin/users", adminMiddleware, async (req: any, res) => {
    try {
      // Get all users (admin functionality)
      if (process.env.MONGODB_URI) {
        const { UserModel } = await import("./mongo");
        const users = await UserModel.find({}).lean().exec() as any[];
        const mappedUsers = users.map((u: any) => ({
          id: u._id.toString(),
          email: u.email,
          name: u.name,
          role: u.role,
        }));
        res.json(mappedUsers);
      } else {
        // For in-memory storage, return all users
        const allUsers = Array.from((storage as any).users.values());
        res.json(allUsers);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:id", adminMiddleware, async (req: any, res) => {
    try {
      const { name, email, role } = req.body;
      if (process.env.MONGODB_URI) {
        const { UserModel } = await import("./mongo");
        const updatedUser = await UserModel.findByIdAndUpdate(
          req.params.id,
          { name, email, role },
          { new: true }
        ).lean().exec() as any;
        if (!updatedUser) {
          return res.status(404).json({ message: "User not found" });
        }
        res.json({
          id: updatedUser._id.toString(),
          email: updatedUser.email,
          name: updatedUser.name,
          role: updatedUser.role,
        });
      } else {
        const user = await storage.getUser(req.params.id);
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }
        // Update in-memory storage
        const updatedUser = { ...user, name, email, role };
        (storage as any).users.set(req.params.id, updatedUser);
        res.json(updatedUser);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to update user" });
    }
  });

  app.delete("/api/admin/users/:id", adminMiddleware, async (req: any, res) => {
    try {
      if (process.env.MONGODB_URI) {
        const { UserModel } = await import("./mongo");
        const deletedUser = await UserModel.findByIdAndDelete(req.params.id).exec();
        if (!deletedUser) {
          return res.status(404).json({ message: "User not found" });
        }
        res.json({ message: "User deleted successfully" });
      } else {
        const success = (storage as any).users.delete(req.params.id);
        if (!success) {
          return res.status(404).json({ message: "User not found" });
        }
        res.json({ message: "User deleted successfully" });
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to delete user" });
    }
  });

  app.get("/api/admin/rooms", adminMiddleware, async (req: any, res) => {
    try {
      const rooms = await storage.getRooms();
      res.json(rooms);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch rooms" });
    }
  });

  app.put("/api/admin/rooms/:id", adminMiddleware, async (req: any, res) => {
    try {
      const updateData = req.body;
      if (process.env.MONGODB_URI) {
        const { RoomModel } = await import("./mongo");
        const updatedRoom = await RoomModel.findByIdAndUpdate(
          req.params.id,
          updateData,
          { new: true }
        ).lean().exec() as any;
        if (!updatedRoom) {
          return res.status(404).json({ message: "Room not found" });
        }
        res.json({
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
        });
      } else {
        const room = await storage.getRoom(req.params.id);
        if (!room) {
          return res.status(404).json({ message: "Room not found" });
        }
        // Update in-memory storage
        const updatedRoom = { ...room, ...updateData };
        (storage as any).rooms.set(req.params.id, updatedRoom);
        res.json(updatedRoom);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to update room" });
    }
  });

  app.delete("/api/admin/rooms/:id", adminMiddleware, async (req: any, res) => {
    try {
      if (process.env.MONGODB_URI) {
        const { RoomModel } = await import("./mongo");
        const deletedRoom = await RoomModel.findByIdAndDelete(req.params.id).exec();
        if (!deletedRoom) {
          return res.status(404).json({ message: "Room not found" });
        }
        await deleteImages(deletedRoom.imageUrls);
        res.json({ message: "Room deleted successfully" });
      } else {
        const success = (storage as any).rooms.delete(req.params.id);
        if (!success) {
          return res.status(404).json({ message: "Room not found" });
        }
        res.json({ message: "Room deleted successfully" });
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to delete room" });
    }
  });

  app.get("/api/admin/stats", adminMiddleware, async (req: any, res) => {
    try {
      let userCount = 0;
      let roomCount = 0;
      let adminCount = 0;
      let bookingCount = 0;
      let subscriptionCount = 0;

      if (process.env.MONGODB_URI) {
        const { UserModel, RoomModel, BookingModel, SubscriptionModel } = await import("./mongo");
        userCount = await UserModel.countDocuments().exec();
        roomCount = await RoomModel.countDocuments().exec();
        adminCount = await UserModel.countDocuments({ role: 'admin' }).exec();
        bookingCount = await BookingModel.countDocuments().exec();
        subscriptionCount = await SubscriptionModel.countDocuments().exec();
      } else {
        userCount = (storage as any).users.size;
        roomCount = (storage as any).rooms.size;
        adminCount = Array.from((storage as any).users.values()).filter((u: any) => u.role === 'admin').length;
        bookingCount = (storage as any).bookings.size;
        subscriptionCount = (storage as any).subscriptions.size;
      }

      res.json({
        totalUsers: userCount,
        totalRooms: roomCount,
        totalAdmins: adminCount,
        totalBookings: bookingCount,
        totalSubscriptions: subscriptionCount,
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch stats" });
    }
  });

  app.get("/api/admin/bookings", adminMiddleware, async (req: any, res) => {
    try {
      if (process.env.MONGODB_URI) {
        const { BookingModel, UserModel, RoomModel } = await import("./mongo");
        const bookings = await BookingModel.find({})
          .populate('userId', 'name email')
          .populate('roomId', 'title location')
          .lean()
          .exec() as any[];

        const mappedBookings = bookings.map((b: any) => ({
          id: b._id.toString(),
          userId: b.userId?._id?.toString() || b.userId,
          roomId: b.roomId?._id?.toString() || b.roomId,
          checkIn: b.checkIn,
          checkOut: b.checkOut,
          totalPrice: b.totalPrice,
          status: b.status,
          createdAt: b.createdAt,
          user: b.userId ? {
            name: b.userId.name,
            email: b.userId.email,
          } : undefined,
          room: b.roomId ? {
            title: b.roomId.title,
            location: b.roomId.location,
          } : undefined,
        }));
        res.json(mappedBookings);
      } else {
        // For in-memory storage, get all bookings with user and room details
        const allBookings = Array.from((storage as any).bookings.values());
        const bookingsWithDetails = await Promise.all(
          allBookings.map(async (booking: any) => {
            const user = await storage.getUser(booking.userId);
            const room = await storage.getRoom(booking.roomId);
            return {
              ...booking,
              user: user ? { name: user.name, email: user.email } : undefined,
              room: room ? { title: room.title, location: room.location } : undefined,
            };
          })
        );
        res.json(bookingsWithDetails);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch bookings" });
    }
  });

  app.get("/api/admin/subscriptions", adminMiddleware, async (req: any, res) => {
    try {
      if (process.env.MONGODB_URI) {
        const { SubscriptionModel, UserModel } = await import("./mongo");
        const subscriptions = await SubscriptionModel.find({})
          .populate('userId', 'name email')
          .lean()
          .exec() as any[];

        const mappedSubscriptions = subscriptions.map((s: any) => ({
          id: s._id.toString(),
          userId: s.userId?._id?.toString() || s.userId,
          plan: s.plan,
          price: s.price,
          status: s.status,
          startDate: s.startDate,
          endDate: s.endDate,
          user: s.userId ? {
            name: s.userId.name,
            email: s.userId.email,
          } : undefined,
        }));
        res.json(mappedSubscriptions);
      } else {
        // For in-memory storage, get all subscriptions with user details
        const allSubscriptions = Array.from((storage as any).subscriptions.values());
        const subscriptionsWithDetails = await Promise.all(
          allSubscriptions.map(async (subscription: any) => {
            const user = await storage.getUser(subscription.userId);
            return {
              ...subscription,
              user: user ? { name: user.name, email: user.email } : undefined,
            };
          })
        );
        res.json(subscriptionsWithDetails);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch subscriptions" });
    }
  });

  app.get("/api/roomrequests", adminMiddleware, async (req: any, res) => {
    try {
      const roomRequests = await storage.getRoomRequests();
      res.json(roomRequests);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch room requests" });
    }
  });

  app.put("/api/roomrequests/:id/status", adminMiddleware, async (req: any, res) => {
    try {
      const { status } = req.body;
      if (!['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const roomRequest = await storage.updateRoomRequestStatus(req.params.id, status);
      if (!roomRequest) {
        return res.status(404).json({ message: "Room request not found" });
      }

      // If accepted, create the actual room and delete the request
      if (status === 'accepted') {
        const roomData = {
          title: roomRequest.title,
          description: roomRequest.description,
          price: roomRequest.price,
          location: roomRequest.location,
          type: roomRequest.type,
          gender: roomRequest.gender,
          amenities: roomRequest.amenities,
          imageUrls: roomRequest.imageUrls,
          available: true,
          rating: 5,
        };
        await storage.createRoom(roomData);

        // Delete the room request from database
        await storage.deleteRoomRequest(req.params.id);
      } else if (status === 'rejected') {
        // Delete the rejected room request from database
        await storage.deleteRoomRequest(req.params.id);
        await deleteImages(roomRequest.imageUrls);
      }

      res.json(roomRequest);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to update room request status" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

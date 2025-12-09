import mongoose from "mongoose";

// Type definitions
export type User = {
  id: string;
  email: string | null;
  phone: string;
  name: string;
  password: string;
  role: 'owner' | 'tenant' | 'admin';
  firebaseUid?: string;
};

export type InsertUser = Omit<User, 'id'>;

export type RoomRequest = {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  type: string;
  gender: string;
  amenities: string[];
  imageUrls: string[];
  userId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
};

export type InsertRoomRequest = Omit<RoomRequest, 'id' | 'createdAt' | 'status'>;

export type Room = {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  type: string;
  gender: string;
  amenities: string[];
  imageUrls: string[];
  available: boolean;
  rating: number;
};

export type InsertRoom = Omit<Room, 'id'>;

export type Booking = {
  id: string;
  userId: string;
  roomId: string;
  checkIn: Date;
  checkOut: Date;
  totalPrice: number;
  status: string;
  createdAt: Date;
};

export type InsertBooking = Omit<Booking, 'id' | 'createdAt'>;

export type Subscription = {
  id: string;
  userId: string;
  plan: string;
  price: number;
  status: string;
  startDate: Date;
  endDate: Date;
};

export type InsertSubscription = Omit<Subscription, 'id'>;

export type Review = {
  id: string;
  roomId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: Date;
};

export type InsertReview = Omit<Review, 'id' | 'createdAt'>;



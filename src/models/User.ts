import { Document, Schema, model, models } from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";

// Mongoose User Schema Interface
export interface IUser extends Document {
  email: string;
  password: string; // Hashed password
  name: string;
  role: 'admin' | 'store-manager' | 'customer' | 'delivery-partner';
  phone?: string;
  address?: string;
  isEmailVerified: boolean;
  isActive: boolean;
  lastLogin?: Date;
  cart: Array<{
    productId: string;
    quantity: number;
    priceAtAddition: number;
  }>;
  passwordResetToken?: string;
  passwordResetExpires?: number;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
  // Method to compare password
  comparePassword(candidatePassword: string): Promise<boolean>;
  // Method to generate JWT
  generateAuthToken(): string;
}

// Schema definition
const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password in queries
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name must be at most 50 characters'],
    },
    role: {
      type: String,
      required: true,
      enum: {
        values: ['admin', 'store-manager', 'customer', 'delivery-partner'],
        message: 'Invalid role',
      },
      default: 'customer',
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    cart: {
      type: [{
        productId: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        priceAtAddition: { type: Number, required: true, min: 0 },
      }],
      default: [],
    },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Number, select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Index for email uniqueness
userSchema.index({ email: 1 }, { unique: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  const user = this;
  // Only hash the password if it has been modified (or is new)
  if (!user.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password as string, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to generate JWT
userSchema.methods.generateAuthToken = function (): string {
  const user = this as IUser;
  const token = jwt.sign(
    {
      _id: user._id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
    },
    process.env.JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
  return token;
};

// Static method to find user by email
userSchema.statics.findByEmail = async function (email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

// Export model
const User = models.User || model<IUser>('User', userSchema);

export default User;
export type { IUser };
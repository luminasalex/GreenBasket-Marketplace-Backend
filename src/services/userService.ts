import User from "../models/User";
import { comparePassword, generateAuthToken, hashPassword, IUser } from "../models/User";
import { toObjectId, withTimestamps } from "../utils/mongo";
import { z } from "zod";

/** Validation schemas */
const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
});

const updateProfileSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
});

/** User service class */
class UserService {
  /** Register a new user */
  async register(
    email: string,
    password: string,
    name: string
  ): Promise<{ user: any; token: string }> {
    // Validate input
    const result = registerSchema.safeParse({ email, password, name });
    if (!result.success) {
      const errorDetails = result.error.format();
      const firstField = Object.keys(errorDetails)[0];
      const firstMessage = errorDetails[firstField][0];
      throw new Error(firstMessage);
    }

    const { email: emailResult, password: passwordResult, name: nameResult } =
      result.data;

    // Check if user already exists
    const existingUser = await User.findOne({ email: emailResult.toLowerCase() });
    if (existingUser) {
      throw new Error("An account with this email already exists");
    }

    // Create new user with 'customer' role by default
    const userDocument = withTimestamps({
      email: emailResult.toLowerCase(),
      password: await hashPassword(password),
      name: nameResult,
      role: "customer",
      isEmailVerified: false,
      isActive: true,
      cart: [],
      tokenVersion: 0,
    });

    const { insertedId } = await User.insertOne(userDocument);
    const user = { ...userDocument, _id: insertedId } as IUser;

    // Generate auth token
    const token = generateAuthToken(user);

    return { user, token };
  }

  /** Login user */
  async login(email: string, password: string): Promise<{ user: any; token: string }> {
    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new Error("Invalid email or password");
    }

    // Check if account is active
    if (!user.isActive) {
      throw new Error("Account is deactivated");
    }

    // Check if password is correct
    const isPasswordValid = await comparePassword(user, password);
    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    // Generate auth token
    const token = user.generateAuthToken();

    // Remove password from user object
    const { password: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token };
  }

  /** Get user profile */
  async getProfile(userId: string): Promise<any> {
    const user = await User.findOne({ _id: toObjectId(userId) }, { projection: { password: 0 } });
    if (!user) {
      throw new Error("User not found");
    }
    return user;
  }

  /** Update user profile */
  async updateProfile(
    userId: string,
    data: { name?: string; phone?: string; address?: string }
  ): Promise<any> {
    const result = updateProfileSchema.safeParse(data);
    if (!result.success) {
      throw new Error("Invalid input data");
    }

    const updatedUser = await User.findOneAndUpdate(
      { _id: toObjectId(userId) },
      { $set: { ...result.data, updatedAt: new Date() } },
      { returnDocument: "after", projection: { password: 0 } }
    );

    if (!updatedUser) {
      throw new Error("User not found");
    }

    return updatedUser;
  }

  /** Change password */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await User.findOne({ _id: toObjectId(userId) });
    if (!user) {
      throw new Error("User not found");
    }

    // Check current password
    const isCurrentPasswordValid = await comparePassword(user, currentPassword);
    if (!isCurrentPasswordValid) {
      throw new Error("Current password is incorrect");
    }

    // Update password
    await User.updateOne(
      { _id: user._id },
      { $set: { password: await hashPassword(newPassword), updatedAt: new Date() } }
    );
  }

  /** Find user by email */
  async findByEmail(email: string): Promise<any | null> {
    return User.findOne({ email: email.toLowerCase() });
  }

  /** Get all users (admin only) */
  async getAll(): Promise<any[]> {
    return User.find({}, { projection: { password: 0 } }).sort({ createdAt: -1 }).toArray();
  }

  /** Delete user (admin only) */
  async delete(userId: string): Promise<void> {
    const result = await User.deleteOne({ _id: toObjectId(userId) });
    if (result.deletedCount === 0) {
      throw new Error("User not found");
    }
  }
}

export default new UserService();
import User from "../models/User";
import { IUser, z } from "zod";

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
    const existingUser = await User.findByEmail(emailResult);
    if (existingUser) {
      throw new Error("An account with this email already exists");
    }

    // Create new user with 'customer' role by default
    const user = new User({
      email: emailResult.toLowerCase(),
      password,
      name: nameResult,
      role: "customer",
    });

    await user.save();

    // Generate auth token
    const token = user.generateAuthToken();

    return { user, token };
  }

  /** Login user */
  async login(email: string, password: string): Promise<{ user: any; token: string }> {
    // Find user by email
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error("Invalid email or password");
    }

    // Check if account is active
    if (!user.isActive) {
      throw new Error("Account is deactivated");
    }

    // Check if password is correct
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    // Generate auth token
    const token = user.generateAuthToken();

    // Remove password from user object
    const { password: _, ...userWithoutPassword } = user.toObject();

    return { user: userWithoutPassword, token };
  }

  /** Get user profile */
  async getProfile(userId: string): Promise<any> {
    const user = await User.findById(userId).select("-password");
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

    const updatedUser = await User.findByIdAndUpdate(userId, result.data, {
      new: true,
      runValidators: true,
    }).select("-password");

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
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Check current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      throw new Error("Current password is incorrect");
    }

    // Update password
    user.password = newPassword;
    await user.save();
  }

  /** Find user by email */
  async findByEmail(email: string): Promise<any | null> {
    return User.findOne({ email: email.toLowerCase() });
  }

  /** Get all users (admin only) */
  async getAll(): Promise<any[]> {
    return User.find({}, "-password").sort({ createdAt: -1 });
  }

  /** Delete user (admin only) */
  async delete(userId: string): Promise<void> {
    const result = await User.deleteOne({ _id: userId });
    if (result.deletedCount === 0) {
      throw new Error("User not found");
    }
  }
}

export default new UserService();
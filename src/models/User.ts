import { Document, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getCollection } from "../database";

export interface IUser extends Document {
  _id?: ObjectId;
  email: string;
  password: string;
  name: string;
  role: "admin" | "store-manager" | "customer" | "delivery-partner";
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
}

const User = getCollection<IUser>("users");

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

export const comparePassword = (
  user: IUser,
  candidatePassword: string
): Promise<boolean> => bcrypt.compare(candidatePassword, user.password);

export const generateAuthToken = (user: IUser): string =>
  jwt.sign(
    {
      _id: user._id?.toString(),
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
    },
    process.env.JWT_SECRET as string,
    { expiresIn: (process.env.JWT_EXPIRES_IN || "1d") as jwt.SignOptions["expiresIn"] }
  );

export default User;

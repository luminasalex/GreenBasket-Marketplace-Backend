import { Router, Request, Response } from "express";
import User, { comparePassword, generateAuthToken, hashPassword, IUser } from "../models/User";
import { toObjectId, withTimestamps } from "../utils/mongo";
import { z } from "zod";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendPasswordResetEmail } from "../utils/email";
import { authenticate } from "../middleware/authenticate";

// Validation schemas
const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const resetPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

const newPasswordSchema = z.object({
  token: z.string().refine((token) => token.length > 0),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Router
const router = Router();

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post(
  "/register",
  async (req: Request, res: Response) => {
    // Validate request body
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: "Invalid input data",
          details: result.error.format(),
        },
      });
      return;
    }

    const { email, password, name } = result.data;

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_AUTH_EMAIL_EXISTS",
          message: "An account with this email already exists",
        },
      });
      return;
    }

    // Create new user with 'customer' role by default
    const userData = withTimestamps({
      email: email.toLowerCase(),
      password: await hashPassword(password),
      name,
      role: "customer", // Default role for new registrations
      isEmailVerified: false,
      isActive: true,
      cart: [],
      tokenVersion: 0,
    });

    try {
      const { insertedId } = await User.insertOne(userData);
      const user = { ...userData, _id: insertedId } as IUser;

      // Generate auth token
      const token = generateAuthToken(user);

      res.status(201).json({
        success: true,
        data: {
          token,
          user: {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: "Failed to create user account",
          details: error.message,
        },
      });
    }
  }
);

// @route   POST /api/auth/login
// @desc    User login
// @access  Public
router.post(
  "/login",
  async (req: Request, res: Response) => {
    // Validate request body
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: "Invalid input data",
          details: result.error.format(),
        },
      });
      return;
    }

    const { email, password } = result.data;

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_INVALID_CREDENTIALS",
          message: "Invalid email or password",
        },
      });
      return;
    }

    // Check if account is active
    if (!user.isActive) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_ACCOUNT_DEACTIVATED",
          message: "Account is deactivated",
        },
      });
      return;
    }

    // Check if password is correct
    const isPasswordValid = await comparePassword(user, password);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_INVALID_CREDENTIALS",
          message: "Invalid email or password",
        },
      });
      return;
    }

    // Generate auth token
    const token = generateAuthToken(user);

    res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
    });
  }
);

// @route   POST /api/auth/logout
// @desc    User logout
// @access  Private
router.post(
  "/logout",
  authenticate,
  async (req: Request, res: Response) => {
    if (req.user) {
      await User.updateOne({ _id: toObjectId(req.user._id) }, { $inc: { tokenVersion: 1 } });
    }
    res.status(200).json({
      success: true,
      data: null,
    });
  }
);

// @route   POST /api/auth/reset-password-request
// @desc    Send password reset email
// @access  Public
router.post(
  "/reset-password-request",
  async (req: Request, res: Response) => {
    const result = resetPasswordSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: "Invalid input data",
        },
      });
      return;
    }

    const { email } = result.data;

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal if email exists or not - security best practice
      res.status(200).json({
        success: true,
        data: {
          message: "If an account with this email exists, a password reset link has been sent",
        },
      });
      return;
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    const passwordResetExpires = Date.now() + 3600000;
    await User.updateOne(
      { _id: user._id },
      { $set: { passwordResetToken, passwordResetExpires, updatedAt: new Date() } }
    );

    // Send password reset email
    try {
      await sendPasswordResetEmail(email, resetToken);
      res.status(200).json({
        success: true,
        data: {
          message: "If an account with this email exists, a password reset link has been sent",
        },
      });
    } catch (error: any) {
      // Clear the token if email sending fails
      await User.updateOne(
        { _id: user._id },
        { $unset: { passwordResetToken: "", passwordResetExpires: "" }, $set: { updatedAt: new Date() } }
      );

      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_EMAIL_ERROR",
          message: "Failed to send password reset email",
          details: error.message,
        },
      });
    }
  }
);

// @route   POST /api/auth/reset-password
// @desc    Reset password with token
// @access  Public
router.post(
  "/reset-password",
  async (req: Request, res: Response) => {
    const result = newPasswordSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: "Invalid input data",
          details: result.error.format(),
        },
      });
      return;
    }

    const { token, password } = result.data;

    // Find user with valid reset token
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOneAndUpdate(
      { passwordResetToken: tokenHash, passwordResetExpires: { $gt: Date.now() } },
      {
        $unset: { passwordResetToken: "", passwordResetExpires: "" },
        $inc: { tokenVersion: 1 },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: "after" }
    );

    if (!user) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_PASSWORD_RESET_INVALID",
          message: "Password reset token is invalid or has expired",
        },
      });
      return;
    }

    const hashedPassword = await hashPassword(password);
    await User.updateOne(
      { _id: user._id },
      { $set: { password: hashedPassword, updatedAt: new Date() } }
    );

    res.status(200).json({
      success: true,
      data: {
        message: "Password has been reset successfully. You can now log in with your new password",
        // Auto-login after reset
        token: generateAuthToken({ ...user, password: hashedPassword }),
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    });
  }
);

export default router;
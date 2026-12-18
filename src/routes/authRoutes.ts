import { Router, Request, Response } from "express";
import User from "../models/User";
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
    const existingUser = await User.findByEmail(email);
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
    const user = new User({
      email: email.toLowerCase(),
      password,
      name,
      role: "customer", // Default role for new registrations
    });

    try {
      await user.save();

      // Generate auth token
      const token = user.generateAuthToken();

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
    const user = await User.findByEmail(email);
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
    const isPasswordValid = await user.comparePassword(password);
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
    const token = user.generateAuthToken();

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
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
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
    const user = await User.findByEmail(email);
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
    user.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.passwordResetExpires = Date.now() + 3600000; // 1 hour expiry
    await user.save({ validateBeforeSave: false });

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
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });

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
        $set: { passwordResetToken: undefined, passwordResetExpires: undefined },
        $inc: { tokenVersion: 1 },
      },
      { new: true }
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

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      data: {
        message: "Password has been reset successfully. You can now log in with your new password",
        // Auto-login after reset
        token: user.generateAuthToken(),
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
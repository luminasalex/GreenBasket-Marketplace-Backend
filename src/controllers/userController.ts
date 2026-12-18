import { Request, Response, NextFunction } from "express";
import userService from "../services/userService";
import { z } from "zod";

/** Validation schemas for controller middleware */
const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export class UserController {
  /** REGISTER: POST /api/auth/register */
  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = z.object({
        email: z.string().email(),
        password: z.string().min(6),
        name: z.string().min(1),
      }).safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Invalid input data",
            details: result.error.format(),
          },
        });
      }

      const { email, password, name } = result.data;
      const { user, token } = await userService.register(email, password, name);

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
      res.status(400).json({
        success: false,
        error: {
          code: error.message.startsWith("Validation") 
            ? "ERR_VALIDATION_FAILED" 
            : "ERR_AUTH_REGISTRATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** LOGIN: POST /api/auth/login */
  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = loginSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Invalid input data",
            details: result.error.format(),
          },
        });
      }

      const { email, password } = result.data;
      const { user, token } = await userService.login(email, password);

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
    } catch (error: any) {
      res.status(401).json({
        success: false,
        error: {
          code: error.message === "Account is deactivated"
            ? "ERR_AUTH_ACCOUNT_DEACTIVATED"
            : "ERR_AUTH_INVALID_CREDENTIALS",
          message: error.message,
        },
      });
    }
  };

  /** GET ME: GET /api/users/profile */
  getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const user = await userService.getProfile(req.user._id);

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
            phone: user.phone,
            address: user.address,
            isEmailVerified: user.isEmailVerified,
            isActive: user.isActive,
            lastLogin: user.lastLogin,
            createdAt: user.createdAt,
          },
        },
      });
    } catch (error: any) {
      res.status(404).json({
        success: false,
        error: {
          code: "ERR_NOT_FOUND_USER",
          message: error.message,
        },
      });
    }
  };

  /** UPDATE PROFILE: PUT /api/users/profile */
  updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const updatedUser = await userService.updateProfile(req.user._id, req.body);

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: updatedUser._id,
            email: updatedUser.email,
            name: updatedUser.name,
            role: updatedUser.role,
            phone: updatedUser.phone,
            address: updatedUser.address,
          },
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** CHANGE PASSWORD: PUT /api/users/change-password */
  changePassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Current and new passwords are required",
          },
        });
      }

      await userService.changePassword(
        req.user._id,
        currentPassword,
        newPassword
      );

      res.status(200).json({
        success: true,
        data: {
          message: "Password changed successfully",
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message === "Current password is incorrect"
            ? "ERR_AUTH_INVALID_PASSWORD"
            : "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** GET ALL USERS: GET /api/users (admin only) */
  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const users = await userService.getAll();

      res.status(200).json({
        success: true,
        data: {
          users,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** DELETE USER: DELETE /api/users/:id (admin only) */
  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      await userService.delete(id);

      res.status(200).json({
        success: true,
        data: {
          message: "User deleted successfully",
        },
      });
    } catch (error: any) {
      res.status(404).json({
        success: false,
        error: {
          code: "ERR_NOT_FOUND_USER",
          message: error.message,
        },
      });
    }
  };
}

export default new UserController();
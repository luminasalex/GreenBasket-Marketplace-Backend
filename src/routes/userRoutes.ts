import { Router, Request, Response, NextFunction } from "express";
import userController from "../controllers/userController";

const router = Router();

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post("/register", (req: Request, res: Response, next: NextFunction) => {
  userController.register(req, res, next);
});

// @route   POST /api/auth/login
// @desc    User login
// @access  Public
router.post("/login", (req: Request, res: Response, next: NextFunction) => {
  userController.login(req, res, next);
});

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get("/profile", (req: Request, res: Response, next: NextFunction) => {
  userController.getProfile(req, res, next);
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put("/profile", (req: Request, res: Response, next: NextFunction) => {
  userController.updateProfile(req, res, next);
});

// @route   PUT /api/users/change-password
// @desc    Change user password
// @access  Private
router.put("/change-password", (req: Request, res: Response, next: NextFunction) => {
  userController.changePassword(req, res, next);
});

// @route   GET /api/users (admin only)
// @desc    Get all users
// @access  Private (admin)
router.get("/", (req: Request, res: Response, next: NextFunction) => {
  userController.getAll(req, res, next);
});

// @route   DELETE /api/users/:id
// @desc    Delete user
// @access  Private (admin)
router.delete("/:id", (req: Request, res: Response, next: NextFunction) => {
  userController.delete(req, res, next);
});

export default router;
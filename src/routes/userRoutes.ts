import { Router, Request, Response } from "express";
import userController from "../controllers/userController";

const router = Router();

// @route   POST /api/auth/register
// @desc    Register new user
// @access  Public
router.post("/register", (req: Request, res: Response) => {
  userController.register(req, res);
});

// @route   POST /api/auth/login
// @desc    User login
// @access  Public
router.post("/login", (req: Request, res: Response) => {
  userController.login(req, res);
});

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get("/profile", (req: Request, res: Response) => {
  userController.getProfile(req, res);
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put("/profile", (req: Request, res: Response) => {
  userController.updateProfile(req, res);
});

// @route   PUT /api/users/change-password
// @desc    Change user password
// @access  Private
router.put("/change-password", (req: Request, res: Response) => {
  userController.changePassword(req, res);
});

// @route   GET /api/users (admin only)
// @desc    Get all users
// @access  Private (admin)
router.get("/", (req: Request, res: Response) => {
  userController.getAll(req, res);
});

// @route   DELETE /api/users/:id
// @desc    Delete user
// @access  Private (admin)
router.delete("/:id", (req: Request, res: Response) => {
  userController.delete(req, res);
});

export default router;
import express, { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import * as dotenv from "dotenv";
import userRoutes from "./routes/userRoutes";
import storeRoutes from "./routes/storeRoutes";
import productRoutes from "./routes/productRoutes";
import inventoryRoutes from "./routes/inventoryRoutes";
import cartRoutes from "./routes/cartRoutes";
import orderRoutes from "./routes/orderRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import reviewRoutes from "./routes/reviewRoutes";
import authRoutes from "./routes/authRoutes";
import checkoutRoutes from "./routes/checkoutRoutes";
import deliveryPartnerRoutes from "./routes/deliveryPartnerRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import couponRoutes from "./routes/couponRoutes";
import geminiRoutes from "./routes/geminiRoutes";
import cloudinaryRoutes from "./routes/cloudinaryRoutes";
import errorConverter from "./middleware/errorConverter";
import errorHandler from "./middleware/errorHandler";

// Load environment variables
dotenv.config();

// Create Express app
const app = express();

// Parse JSON request bodies
app.use(express.json({ limit: "10kb" }));

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));

// HTTP request logger (development mode)
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/products", productRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/delivery-partners", deliveryPartnerRoutes);
app.use("/api/orders", checkoutRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/ai", geminiRoutes);
app.use("/api/cloudinary", cloudinaryRoutes);

// 404 handler for non-API routes
app.use((req: Request, res: Response) => {
  if (req.path.startsWith("/api")) {
    res.status(404).json({
      success: false,
      error: {
        code: "ERR_NOT_FOUND",
        message: "API endpoint not found",
      },
    });
  } else {
    res.status(404).send("Not found");
  }
});

// Convert error to structured format
app.use(errorConverter);

// Centralized error handler
app.use(errorHandler);

export default app;
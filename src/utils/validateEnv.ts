import { z } from "zod";

// Define environment schema for validation
const envSchema = z.object({
  // Database
  MONGODB_URI: z.string().url("Invalid MongoDB URI format"),

  // Authentication
  JWT_SECRET: z.string().min(32, "JWT secret must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("1d"),
  REFRESH_TOKEN_SECRET: z.string().min(32, "Refresh token secret must be at least 32 characters"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default("30d"),

  // Server
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // API
  API_URL: z.string().url("Invalid API URL format"),
  FRONTEND_URL: z.string().url("Invalid frontend URL format"),

  // Payment Integration (SSLCommerz)
  SSLCOMMERZ_MERCHANT_ID: z.string().min(1, "SSLCommerz merchant ID required"),
  SSLCOMMERZ_STORE_ID: z.string().min(1, "SSLCommerz store ID required"),
  SSLCOMMERZ_API_KEY: z.string().min(1, "SSLCommerz API key required"),
  SSLCOMMERZ_SID_KEY: z.string().min(1, "SSLCommerz SID key required"),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().min(1, "Cloudinary cloud name required"),
  CLOUDINARY_API_KEY: z.string().min(1, "Cloudinary API key required"),
  CLOUDINARY_API_SECRET: z.string().min(1, "Cloudinary API secret required"),

  // AI/Gemini
  GEMINI_API_KEY: z.string().min(1, "Gemini API key required"),

  // bKash integration (optional)
  bKASH_API_KEY: z.string().optional(),
  bKASH_API_SECRET: z.string().optional(),
});

// Parse and validate environment variables
const env = envSchema.parse(process.env);

export default env;
export type { envSchema };
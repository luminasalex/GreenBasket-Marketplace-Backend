import "dotenv/config";
import connectDB from "./database";
import app from "./app";

const port = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(port, () => {
    console.log(`🚀 GreenBasket Backend running at http://localhost:${port}`);
    console.log(`📅 Environment: ${process.env.NODE_ENV || "development"}`);
  });
}).catch((error: unknown) => {
  console.error("❌ MongoDB connection error:", error);
  process.exit(1);
});
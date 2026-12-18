// Database setup for tests
import mongoose from "mongoose";

// Mock heavy modules to avoid actual DB connection in some cases
// or configure test database

// We'll use an in-memory approach or configure test URI
// For now, this file can be used to configure test database connection

beforeAll(async () => {
  // Test database configuration
  // Uncomment and configure if you have a test MongoDB instance
  // await mongoose.connect(process.env.MONGODB_URI_TEST || "mongodb://localhost:27017/greenbasket_test");
});

afterAll(async () => {
  await mongoose.connection.close();
});

beforeEach(async () => {
  // Clear all collections before each test
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});
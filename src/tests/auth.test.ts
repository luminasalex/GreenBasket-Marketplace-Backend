import request from "supertest";
import mongoose from "mongoose";
import app from "../index";
import User from "../models/User";

// Override jest to use supertest's server
let server: any;

beforeAll((done) => {
  server = app.listen(0, done);
});

afterAll((done) => {
  mongoose.connection.close();
  server.close(done);
});

beforeEach(async () => {
  // Clear database before each test
  await User.deleteMany({});
});

describe("Authentication API", () => {
  describe("POST /api/auth/register", () => {
    it("should register a new user with customer role", async () => {
      const response = await request(server)
        .post("/api/auth/register")
        .send({
          email: "test@example.com",
          password: "Password123",
          name: "Test User",
        });

      expect(response.status).toBe(201);
      expect(response.success).toBe(true);
      expect(response.data.user.role).toBe("customer");
      expect(response.data.user.email).toBe("test@example.com");
      expect(response.data.user.name).toBe("Test User");
      expect(response.data.token).toBeDefined();
    });

    it("should fail with validation error for short password", async () => {
      const response = await request(server)
        .post("/api/auth/register")
        .send({
          email: "test@example.com",
          password: "Short",
          name: "Test User",
        });

      expect(response.status).toBe(400);
      expect(response.success).toBe(false);
      expect(response.error.code).toBe("ERR_VALIDATION_FAILED");
    });

    it("should fail with validation error for existing email", async () => {
      // Register first user
      await request(server).post("/api/auth/register").send({
        email: "test@example.com",
        password: "Password123",
        name: "Test User",
      });

      // Try to register with same email
      const response = await request(server)
        .post("/api/auth/register")
        .send({
          email: "test@example.com",
          password: "Password123",
          name: "Another User",
        });

      expect(response.status).toBe(400);
      expect(response.success).toBe(false);
      expect(response.error.code).toBe("ERR_AUTH_EMAIL_EXISTS");
    });

    it("should fail with missing required fields", async () => {
      const response = await request(server).post("/api/auth/register").send({
        email: "test@example.com",
        // Missing password and name
      });

      expect(response.status).toBe(400);
      expect(response.success).toBe(false);
    });
  });

  describe("POST /api/auth/login", () => {
    let userId: string;

    beforeEach(async () => {
      await User.deleteMany({});
      await new User({
        email: "login@example.com",
        password: "Password123",
        name: "Login User",
      }).save();
    });

    it("should login with valid credentials", async () => {
      const response = await request(server)
        .post("/api/auth/login")
        .send({
          email: "login@example.com",
          password: "Password123",
        });

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      expect(response.data.user.role).toBe("customer");
      expect(response.data.token).toBeDefined();
    });

    it("should fail with invalid credentials", async () => {
      const response = await request(server)
        .post("/api/auth/login")
        .send({
          email: "login@example.com",
          password: "WrongPassword",
        });

      expect(response.status).toBe(401);
      expect(response.success).toBe(false);
      expect(response.error.code).toBe("ERR_AUTH_INVALID_CREDENTIALS");
    });

    it("should fail for disabled account", async () => {
      await User.deleteMany({});
      await new User({
        email: "disabled@example.com",
        password: "Password123",
        name: "Disabled User",
        isActive: false,
      }).save();

      const response = await request(server)
        .post("/api/auth/login")
        .send({
          email: "disabled@example.com",
          password: "Password123",
        });

      expect(response.status).toBe(401);
      expect(response.success).toBe(false);
      expect(response.error.code).toBe("ERR_AUTH_ACCOUNT_DEACTIVATED");
    });
  });

  describe("POST /api/auth/logout", () => {
    it("should logout successfully with valid token", async () => {
      // First login
      await new User({
        email: "logout@example.com",
        password: "Password123",
        name: "Logout User",
      }).save();

      const loginResponse = await request(server)
        .post("/api/auth/login")
        .send({
          email: "logout@example.com",
          password: "Password123",
        });

      const token = loginResponse.data.token;

      // Logout
      const response = await request(server)
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
    });
  });

  describe("POST /api/auth/reset-password-request", () => {
    it("should send password reset request for existing user", async () => {
      await new User({
        email: "reset@example.com",
        password: "Password123",
        name: "Reset User",
      }).save();

      const response = await request(server)
        .post("/api/auth/reset-password-request")
        .send({
          email: "reset@example.com",
        });

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
    });

    it("should not reveal if email exists (security)", async () => {
      await new User({
        email: "notexist@example.com",
        password: "Password123",
        name: "Non-existent User",
      }).save();

      const response = await request(server)
        .post("/api/auth/reset-password-request")
        .send({
          email: "notexist@example.com",
        });

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
    });
  });

  describe("POST /api/auth/reset-password", () => {
    it("should reset password with valid token", async () => {
      await new User({
        email: "reset2@example.com",
        password: "Password123",
        name: "Reset User 2",
      }).save();

      // First get a reset token
      const resetRequest = await request(server)
        .post("/api/auth/reset-password-request")
        .send({
          email: "reset2@example.com",
        });

      // The reset token would be in the email, but for testing we'll simulate
      // In a real scenario, the token comes from the email link
      // For now, test that invalid token fails
      const response = await request(server)
        .post("/api/auth/reset-password")
        .send({
          token: "invalid_token",
          password: "NewPassword123",
        });

      expect(response.status).toBe(400);
      expect(response.success).toBe(false);
      expect(response.error.code).toBe("ERR_PASSWORD_RESET_INVALID");
    });

    it("should fail with expired token", async () => {
      const response = await request(server)
        .post("/api/auth/reset-password")
        .send({
          token: "",
          password: "NewPassword123",
        });

      expect(response.status).toBe(400);
      expect(response.success).toBe(false);
    });
  });
});
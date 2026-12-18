import request from "supertest";
import app from "../app";
import User from "../models/User";
import { hashPassword } from "../models/User";
import { withTimestamps } from "../utils/mongo";

describe("Authentication API", () => {
  it("registers a user and stores a hashed password in MongoDB", async () => {
    const response = await request(app).post("/api/auth/register").send({
      email: "test@example.com",
      password: "Password123",
      name: "Test User",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.role).toBe("customer");
    expect(response.body.data.user.email).toBe("test@example.com");
    expect(response.body.data.token).toBeDefined();

    const savedUser = await User.findOne({ email: "test@example.com" });
    expect(savedUser?.password).not.toBe("Password123");
  });

  it("rejects duplicate email addresses", async () => {
    await request(app).post("/api/auth/register").send({
      email: "test@example.com",
      password: "Password123",
      name: "Test User",
    });

    const response = await request(app).post("/api/auth/register").send({
      email: "test@example.com",
      password: "Password123",
      name: "Another User",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("ERR_AUTH_EMAIL_EXISTS");
  });

  it("logs in using a password stored in MongoDB", async () => {
    await User.insertOne(
      withTimestamps({
        email: "login@example.com",
        password: await hashPassword("Password123"),
        name: "Login User",
        role: "customer" as const,
        isEmailVerified: false,
        isActive: true,
        cart: [],
        tokenVersion: 0,
      })
    );

    const response = await request(app).post("/api/auth/login").send({
      email: "login@example.com",
      password: "Password123",
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
  });
});

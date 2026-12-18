import { ObjectId } from "mongodb";
import request from "supertest";
import app from "../app";
import Product from "../models/Product";
import Store from "../models/Store";
import { withTimestamps } from "../utils/mongo";

describe("Product API", () => {
  const storeId = new ObjectId().toString();

  beforeEach(async () => {
    await Store.insertOne(
      withTimestamps({
        _id: new ObjectId(storeId),
        name: "Test Store",
        owner: "admin_user",
        category: "grocery",
        location: { type: "Point" as const, coordinates: [90.3643, 23.8103] as [number, number] },
        deliveryFee: 0,
        minimumOrder: 0,
        isActive: true,
        rating: 0,
        totalReviews: 0,
        isDeliveryAvailable: true,
        workingHours: "09:00-21:00",
      })
    );
  });

  it("saves product image URLs in MongoDB", async () => {
    const imageUrl = "https://example.com/product.jpg";
    const response = await request(app)
      .post(`/api/products/${storeId}`)
      .send({
        name: "Fresh Apples",
        slug: "fresh-apples",
        category: "fruit",
        price: 100,
        sku: "APPLE-001",
        images: [imageUrl],
        stock: 5,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.product.images).toEqual([imageUrl]);

    const product = await Product.findOne({ slug: "fresh-apples" });
    expect(product?.images).toEqual([imageUrl]);
  });

  it("rejects invalid image URLs", async () => {
    const response = await request(app)
      .post(`/api/products/${storeId}`)
      .send({
        name: "Fresh Apples",
        slug: "fresh-apples",
        category: "fruit",
        price: 100,
        sku: "APPLE-001",
        images: ["not-a-url"],
        stock: 5,
      });

    expect(response.status).toBe(400);
  });
});

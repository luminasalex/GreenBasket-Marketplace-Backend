import request from "supertest";
import mongoose from "mongoose";
import app from "../index";
import Product from "../models/Product";
import Store from "../models/Store";
import User from "../models/User";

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
  await Product.deleteMany({});
  await Store.deleteMany({});
  await User.deleteMany({});
});

describe("Product API", () => {
  let storeId: string;

  beforeEach(async () => {
    // Create a store first
    const store = new Store({
      name: "Test Store",
      description: "Test store description",
      owner: "admin_user",
      category: "grocery",
      location: {
        type: "Point",
        coordinates: [90.3643, 23.8103],
      },
    });
    await store.save();
    storeId = store._id.toString();
  });

  describe("GET /api/products", () => {
    it("should get products with pagination", async () => {
      // Create some products
      await new Product({
        name: "Product 1",
        slug: "product-1",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "PROD-001",
        images: ["https://example.com/img1.jpg"],
        stock: 50,
        lowStockThreshold: 5,
        isActive: true,
      }).save();

      await new Product({
        name: "Product 2",
        slug: "product-2",
        store: storeId,
        category: "grocery",
        price: 200,
        sku: "PROD-002",
        images: ["https://example.com/img2.jpg"],
        stock: 30,
        lowStockThreshold: 5,
        isActive: true,
      }).save();

      const response = await request(server).get("/api/products?page=1&limit=10");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      expect(response.data.products).toBeArrayOfLength(2);
      expect(response.data.pagination).toHaveProperty("currentPage");
      expect(response.data.pagination).toHaveProperty("totalPages");
    });

    it("should filter by category", async () => {
      const response = await request(server)
        .get("/api/products?category=grocery");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // All returned products should be in grocery category
      response.data.products.forEach((product: any) => {
        expect(product.category).toBe("grocery");
      });
    });

    it("should search by name", async () => {
      const response = await request(server).get("/api/products?search=Product");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // Products should match the search term
      expect(response.data.products.length).toBeGreaterThan(0);
    });

    it("should filter by min/max price", async () => {
      const response = await request(server).get(
        "/api/products?minPrice=50&maxPrice=150"
      );

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // All returned products should be in price range
      response.data.products.forEach((product: any) => {
        expect(product.price).toBeGreaterThanOrEqual(50);
        expect(product.price).toBeLessThanOrEqual(150);
      });
    });

    it("should filter by inStockOnly", async () => {
      // Create a product with 0 stock
      await new Product({
        name: "Out of Stock",
        slug: "out-stock",
        store: storeId,
        category: "grocery",
        price: 50,
        sku: "PROD-003",
        images: ["https://example.com/img3.jpg"],
        stock: 0,
        lowStockThreshold: 5,
        isActive: true,
      }).save();

      const response = await request(server).get("/api/products?inStockOnly=true");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // Should only return products with stock > 0
      response.data.products.forEach((product: any) => {
        expect(product.stock).toBeGreaterThan(0);
      });
    });

    it("should sort by rating", async () => {
      // Create products with different ratings
      await new Product({
        name: "Low Rating",
        slug: "low-rating",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "PROD-004",
        images: ["https://example.com/img4.jpg"],
        stock: 50,
        lowStockThreshold: 5,
        averageRating: 2,
        isActive: true,
      }).save();

      await new Product({
        name: "High Rating",
        slug: "high-rating",
        store: storeId,
        category: "grocery",
        price: 200,
        sku: "PROD-005",
        images: ["https://example.com/img5.jpg"],
        stock: 30,
        lowStockThreshold: 5,
        averageRating: 5,
        isActive: true,
      }).save();

      const response = await request(server).get("/api/products?sortBy=rating:desc");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // First product should have higher rating
      if (response.data.products.length > 1) {
        expect(response.data.products[0].averageRating).toBeGreaterThanOrEqual(
          response.data.products[1].averageRating
        );
      }
    });
  });

  describe("GET /api/products/:id", () => {
    it("should get a single product", async () => {
      const product = new Product({
        name: "Test Product",
        slug: "test-product",
        store: storeId,
        category: "grocery",
        price: 150,
        sku: "PROD-006",
        images: ["https://example.com/img6.jpg"],
        stock: 25,
        lowStockThreshold: 5,
        isActive: true,
      }).save();

      const response = await request(server).get(
        `/api/products/${(await product)._id}`
      );

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      expect(response.data.product.name).toBe("Test Product");
    });

    it("should return 404 for non-existent product", async () => {
      const response = await request(server).get(
        "/api/products/nonexistent_id"
      );

      expect(response.status).toBe(404);
      expect(response.success).toBe(false);
    });
  });

  describe("POST /api/stores/:storeId/products", () => {
    it("should create a product", async () => {
      const response = await request(server)
        .post(`/api/stores/${storeId}/products`)
        .send({
          name: "New Product",
          slug: "new-product",
          category: "grocery",
          price: 75,
          sku: "NEW-PROD",
          images: ["https://example.com/img.jpg"],
          stock: 40,
        });

      expect(response.status).toBe(201);
      expect(response.success).toBe(true);
      expect(response.data.product.name).toBe("New Product");
      expect(response.data.product.store).toBe(storeId);
    });

    it("should fail if store not found", async () => {
      const response = await request(server)
        .post("/api/stores/invalid_id/products")
        .send({
          name: "New Product",
          slug: "new-product",
          category: "grocery",
          price: 75,
          sku: "NEW-PROD",
        });

      expect(response.status).toBe(404);
      expect(response.success).toBe(false);
    });
  });

  describe("PUT /api/products/:id", () => {
    it("should update a product", async () => {
      const createdProduct = await new Product({
        name: "Original",
        slug: "original",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "ORIG",
        images: ["https://example.com/img.jpg"],
        stock: 50,
        isActive: true,
      }).save();

      const response = await request(server)
        .put(`/api/products/${createdProduct._id}`)
        .send({
          name: "Updated",
          price: 120,
        });

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      expect(response.data.product.name).toBe("Updated");
      expect(response.data.product.price).toBe(120);
    });
  });

  describe("PATCH /api/products/:id/toggle-active", () => {
    it("should toggle product active status", async () => {
      const createdProduct = await new Product({
        name: "Toggle Product",
        slug: "toggle",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "TOGG",
        images: ["https://example.com/img.jpg"],
        stock: 50,
        isActive: true,
      }).save();

      // Deactivate
      const deactivateResponse = await request(server).patch(
        `/api/products/${createdProduct._id}/toggle-active`
      );

      expect(deactivateResponse.status).toBe(200);
      expect(deactivateResponse.success).toBe(true);
      expect(deactivateResponse.data.product.isActive).toBe(false);

      // Reactivate
      const activateResponse = await request(server).patch(
        `/api/products/${createdProduct._id}/toggle-active`
      );

      expect(activateResponse.status).toBe(200);
      expect(activateResponse.success).toBe(true);
      expect(activateResponse.data.product.isActive).toBe(true);
    });
  });

  describe("GET /api/products/featured", () => {
    it("should get featured products", async () => {
      // Create featured product
      await new Product({
        name: "Featured Product",
        slug: "featured",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "FEAT",
        images: ["https://example.com/img.jpg"],
        stock: 50,
        isFeatured: true,
        isActive: true,
      }).save();

      // Create non-featured product
      await new Product({
        name: "Normal Product",
        slug: "normal",
        store: storeId,
        category: "grocery",
        price: 200,
        sku: "NORM",
        images: ["https://example.com/img.jpg"],
        stock: 30,
        isFeatured: false,
        isActive: true,
      }).save();

      const response = await request(server).get("/api/products/featured");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // Should only return featured products
      response.data.products.forEach((product: any) => {
        expect(product.isFeatured).toBe(true);
      });
    });
  });

  describe("GET /api/products/low-stock", () => {
    it("should get low stock products", async () => {
      // Create low stock product
      await new Product({
        name: "Low Stock Product",
        slug: "low-stock",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "LOW",
        images: ["https://example.com/img.jpg"],
        stock: 2,
        lowStockThreshold: 5,
        isActive: true,
      }).save();

      // Create normal stock product
      await new Product({
        name: "Normal Stock",
        slug: "normal-stock",
        store: storeId,
        category: "grocery",
        price: 200,
        sku: "NORM",
        images: ["https://example.com/img.jpg"],
        stock: 50,
        lowStockThreshold: 5,
        isActive: true,
      }).save();

      const response = await request(server).get("/api/products/low-stock");

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      // Should only return low stock products
      response.data.products.forEach((product: any) => {
        expect(product.stock).toBeLessThanOrEqual(product.lowStockThreshold);
      });
    });
  });

  describe("POST /api/products/:id/increment-sales", () => {
    it("should increment sales count", async () => {
      const createdProduct = await new Product({
        name: "Sales Product",
        slug: "sales",
        store: storeId,
        category: "grocery",
        price: 100,
        sku: "SALES",
        images: ["https://example.com/img.jpg"],
        stock: 50,
        isActive: true,
      }).save();

      const beforeSales = createdProduct.salesCount;

      const response = await request(server).post(
        `/api/products/${createdProduct._id}/increment-sales`
      );

      expect(response.status).toBe(200);
      expect(response.success).toBe(true);
      expect(response.data.product.salesCount).toBe(beforeSales + 1);
    });
  });
});
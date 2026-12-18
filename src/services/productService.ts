import Product from "../models/Product";
import Store from "../models/Store";
import { IProduct, z } from "zod";

/** Validation schemas */
const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  slug: z.string().min(1, "Product slug is required"),
  store: z.string().refine((val) => val.length > 0, "Store ID is required"),
  category: z.string().min(1, "Category is required"),
  price: z.number().min(0, "Price must be at least 0"),
  compareAtPrice: z.number().optional(),
  sku: z.string().min(1, "SKU is required"),
  tags: z.array(z.string()).default([]),
  images: z.array(z.string()).min(1, "At least one image is required"),
  stock: z.number().min(0, "Stock must be at least 0").default(5),
  lowStockThreshold: z.number().min(0, "Low stock threshold must be at least 0").default(5),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  weight: z.number().optional(),
  dimensions: z
    .object({
      length: z.number().min(0),
      width: z.number().min(0),
      height: z.number().min(0),
    })
    .optional(),
  allergens: z
    .array(z.enum(["nuts", "dairy", "gluten", "soy", "shellfish", "egg"]))
    .optional(),
  nutrition: z
    .object({
      calories: z.number().default(0),
      protein: z.number().default(0),
      carbs: z.number().default(0),
      fat: z.number().default(0),
    })
    .optional(),
});

/** Product service class */
class ProductService {
  /** Create a new product */
  async create(
    storeId: string,
    data: z.infer<typeof productSchema>
  ): Promise<IProduct> {
    // Validate that store exists
    const store = await Store.findById(storeId);
    if (!store) {
      throw new Error("Store not found");
    }

    // Validate input
    const result = productSchema.safeParse(data);
    if (!result.success) {
      throw new Error(result.error.message);
    }

    const productData = result.data;

    // Create product
    const product = new Product({
      ...productData,
      store: storeId,
    });

    await product.save();
    return product;
  }

  /** Get products with pagination and filters */
  async getAll(params: {
    page?: number;
    limit?: number;
    storeId?: string;
    category?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    rating?: number;
    inStockOnly?: boolean;
    isFeatured?: boolean;
    sortBy?: string;
  } = {}): Promise<{
    products: IProduct[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }> {
    const page = params.page || 1;
    const limit = params.limit || 10;
    const skip = (page - 1) * limit;

    const query: any = { isActive: true };
    if (params.storeId) query.store = params.storeId;
    if (params.category) query.category = params.category;
    if (params.search) {
      query.$text = { $search: params.search };
    }
    if (params.minPrice !== undefined)
      query.price = { ...query.price, $gte: params.minPrice };
    if (params.maxPrice !== undefined)
      query.price = { ...query.price, $lte: params.maxPrice };
    if (params.rating !== undefined) query.averageRating = { $gte: params.rating };
    if (params.inStockOnly) query.stock = { $gt: 0 };
    if (params.isFeatured) query.isFeatured = true;

    const sort: any = {};
    if (params.sortBy) {
      const [field, direction] = params.sortBy.split(":");
      sort[field] = direction === "desc" ? -1 : 1;
    } else {
      sort.createdAt = -1;
    }

    const totalItems = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    const products = await Product.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    return {
      products,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        itemsPerPage: limit,
      },
    };
  }

  /** Get product by ID */
  async getById(productId: string): Promise<IProduct | null> {
    return Product.findById(productId);
  }

  /** Update product */
  async update(
    productId: string,
    data: Partial<IProduct>
  ): Promise<IProduct | null> {
    return Product.findByIdAndUpdate(productId, data, { new: true, runValidators: true });
  }

  /** Delete product (soft delete via isActive) */
  async delete(productId: string): Promise<boolean> {
    const result = await Product.updateOne(
      { _id: productId },
      { isActive: false }
    );
    return result.modifiedCount > 0;
  }

  /** Toggle product active status */
  async toggleActive(productId: string): Promise<IProduct | null> {
    return Product.findByIdAndUpdate(
      productId,
      { isActive: { $not: "$isActive" } },
      { new: true }
    );
  }

  /** Get featured products */
  async getFeatured(): Promise<IProduct[]> {
    return Product.findFeatured();
  }

  /** Get products by store */
  async getByStore(storeId: string, params: {
    page?: number;
    limit?: number;
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    inStockOnly?: boolean;
  } = {}): Promise<{
    products: IProduct[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
      itemsPerPage: number;
    };
  }> {
    return this.getAll({
      ...params,
      storeId,
    });
  }

  /** Increment sales count */
  async incrementSales(productId: string): Promise<IProduct | null> {
    return Product.findByIdAndUpdate(
      productId,
      { $inc: { salesCount: 1 } },
      { new: true }
    );
  }

  /** Get low stock products */
  async getLowStock(): Promise<IProduct[]> {
    return Product.find({
      isActive: true,
      stock: { $lte: "$lowStockThreshold" },
    });
  }
}

export default new ProductService();
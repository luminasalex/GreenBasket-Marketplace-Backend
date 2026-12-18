import Store from "../models/Store";
import { IStore, z } from "zod";

/** Validation schemas */
const storeSchema = z.object({
  name: z.string().min(1, "Store name is required"),
  description: z.string().optional(),
  category: z.enum(["grocery", "fresh-food", "bakery", "dairy", "organic", "other"]),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  deliveryFee: z.number().min(0, "Delivery fee cannot be negative").optional(),
  minimumOrder: z.number().min(0, "Minimum order cannot be negative").optional(),
  isDeliveryAvailable: z.boolean().optional(),
  workingHours: z.string().optional(),
});

/** Store service class */
class StoreService {
  /** Create a new store */
  async create(
    ownerId: string,
    name: string,
    description: string,
    category: string,
    latitude?: number,
    longitude?: number
  ): Promise<IStore> {
    // Validate input
    const result = storeSchema.safeParse({
      name,
      description,
      category,
      latitude,
      longitude,
    });
    if (!result.success) {
      throw new Error(result.error.message);
    }

    const storeData = result.data as z.infer<typeof storeSchema>;

    // Create store with geolocation
    const store = new Store({
      name: storeData.name,
      description: storeData.description,
      owner: ownerId,
      category: storeData.category,
      location: {
        type: "Point",
        coordinates: [storeData.longitude || 0, storeData.latitude || 0],
      },
      deliveryFee: storeData.deliveryFee ?? 0,
      minimumOrder: storeData.minimumOrder ?? 0,
      isActive: true,
      rating: 0,
      totalReviews: 0,
    });

    await store.save();
    return store;
  }

  /** Get all stores with pagination and filters */
  async getAll(params: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    isActive?: boolean;
  } = {}): Promise<{
    stores: IStore[];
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

    const query: any = {};
    if (params.category) query.category = params.category;
    if (params.search) {
      query.name = { $regex: params.search, $options: "i" };
    }
    if (params.isActive !== undefined) query.isActive = params.isActive;

    const totalItems = await Store.countDocuments(query);
    const totalPages = Math.ceil(totalItems / limit);

    const stores = await Store.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return {
      stores,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems,
        itemsPerPage: limit,
      },
    };
  }

  /** Get store by ID */
  async getById(storeId: string): Promise<IStore | null> {
    return Store.findById(storeId);
  }

  /** Update store */
  async update(
    storeId: string,
    data: Partial<IStore>
  ): Promise<IStore | null> {
    return Store.findByIdAndUpdate(storeId, data, { new: true, runValidators: true });
  }

  /** Delete store (admin only) */
  async delete(storeId: string): Promise<boolean> {
    const result = await Store.deleteOne({ _id: storeId });
    return result.deletedCount > 0;
  }

  /** Find stores by category */
  async findByCategory(category: string): Promise<IStore[]> {
    return Store.find({ category, isActive: true });
  }

  /** Find nearby stores using geospatial query */
  async findNearby(
    longitude: number,
    latitude: number,
    maxDistanceKm: number
  ): Promise<IStore[]> {
    return Store.findNearby(longitude, latitude, maxDistanceKm * 1000);
  }

  /** Toggle store active status */
  async toggleActive(storeId: string): Promise<IStore | null> {
    return Store.findByIdAndUpdate(
      storeId,
      { isActive: { $not: "$isActive" } },
      { new: true }
    );
  }
}

export default new StoreService();
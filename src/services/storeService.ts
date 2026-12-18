import Store from "../models/Store";
import { z } from "zod";
import { IStore } from "../models/Store";
import { toObjectId, withTimestamps } from "../utils/mongo";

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
  image: z.string().url("Image must be a valid URL").optional(),
  coverImage: z.string().url("Cover image must be a valid URL").optional(),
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
    longitude?: number,
    image?: string,
    coverImage?: string
  ): Promise<IStore> {
    // Validate input
    const result = storeSchema.safeParse({
      name,
      description,
      category,
      latitude,
      longitude,
      image,
      coverImage,
    });
    if (!result.success) {
      throw new Error(result.error.message);
    }

    const storeInput = result.data as z.infer<typeof storeSchema>;

    // Create store with geolocation
    const storeDocument = withTimestamps({
      name: storeInput.name,
      description: storeInput.description,
      owner: ownerId,
      category: storeInput.category,
      location: {
        type: "Point" as const,
        coordinates: [storeInput.longitude || 0, storeInput.latitude || 0] as [number, number],
      },
      deliveryFee: storeInput.deliveryFee ?? 0,
      minimumOrder: storeInput.minimumOrder ?? 0,
      isActive: true,
      rating: 0,
      totalReviews: 0,
      isDeliveryAvailable: storeInput.isDeliveryAvailable ?? true,
      workingHours: storeInput.workingHours ?? "09:00-21:00",
      image: storeInput.image,
      coverImage: storeInput.coverImage,
    });

    const { insertedId } = await Store.insertOne(storeDocument);
    return { ...storeDocument, _id: insertedId } as IStore;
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
      .limit(limit)
      .toArray();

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
    return Store.findOne({ _id: toObjectId(storeId) });
  }

  /** Update store */
  async update(
    storeId: string,
    data: Partial<IStore>
  ): Promise<IStore | null> {
    const imageFields = z.object({
      image: z.string().url("Image must be a valid URL").optional(),
      coverImage: z.string().url("Cover image must be a valid URL").optional(),
    }).safeParse(data);
    if (!imageFields.success) {
      throw new Error(imageFields.error.message);
    }

    return Store.findOneAndUpdate(
      { _id: toObjectId(storeId) },
      { $set: { ...data, ...imageFields.data, updatedAt: new Date() } },
      { returnDocument: "after" }
    );
  }

  /** Delete store (admin only) */
  async delete(storeId: string): Promise<boolean> {
    const result = await Store.deleteOne({ _id: toObjectId(storeId) });
    return result.deletedCount > 0;
  }

  /** Find stores by category */
  async findByCategory(category: string): Promise<IStore[]> {
    return Store.find({ category, isActive: true }).toArray();
  }

  /** Find nearby stores using geospatial query */
  async findNearby(
    longitude: number,
    latitude: number,
    maxDistanceKm: number
  ): Promise<IStore[]> {
    return Store.aggregate<IStore>([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [longitude, latitude] },
          distanceField: "dist.calculated",
          maxDistance: maxDistanceKm * 1000,
          spherical: true,
        },
      },
      { $match: { isActive: true } },
    ]).toArray();
  }

  /** Toggle store active status */
  async toggleActive(storeId: string): Promise<IStore | null> {
    return Store.findOneAndUpdate(
      { _id: toObjectId(storeId) },
      [{ $set: { isActive: { $not: "$isActive" }, updatedAt: new Date() } }],
      { returnDocument: "after" }
    );
  }
}

export default new StoreService();
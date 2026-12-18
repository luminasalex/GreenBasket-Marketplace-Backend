import { MongoClient, Db, Collection, Document } from "mongodb";

const uri =
  process.env.NODE_ENV === "test"
    ? process.env.MONGODB_URI_TEST || "mongodb://127.0.0.1:27017/greenbasket_test"
    : process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI is required");
}

const client = new MongoClient(uri);
const database: Db = client.db();

export const connectDB = async (): Promise<void> => {
  await client.connect();
  await Promise.all([
    database.collection("users").createIndex({ email: 1 }, { unique: true }),
    database.collection("products").createIndex({ slug: 1 }, { unique: true }),
    database.collection("products").createIndex({ name: "text", description: "text" }),
    database.collection("products").createIndex({ store: 1, isActive: 1 }),
    database.collection("stores").createIndex({ location: "2dsphere" }),
    database.collection("deliverypartners").createIndex({ user: 1 }, { unique: true }),
    database.collection("deliverypartners").createIndex({ location: "2dsphere" }),
    database.collection("coupons").createIndex({ code: 1 }, { unique: true }),
    database.collection("categories").createIndex({ slug: 1 }, { unique: true }),
    database.collection("reviews").createIndex({ product: 1, user: 1 }, { unique: true }),
    database.collection("payments").createIndex({ transactionId: 1 }, { unique: true }),
  ]);
  console.log(`✅ MongoDB Connected: ${database.databaseName}`);
};

export const closeDB = async (): Promise<void> => {
  await client.close();
};

export const getDB = (): Db => database;

export const getCollection = <T extends Document>(
  name: string
): Collection<T> => database.collection<T>(name);

export default connectDB;

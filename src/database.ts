import { MongoClient, Db, Collection, Document } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI is required");
}

const client = new MongoClient(uri);
const database: Db = client.db();

export const connectDB = async (): Promise<void> => {
  await client.connect();
  console.log(`✅ MongoDB Connected: ${database.databaseName}`);
};

export const closeDB = async (): Promise<void> => {
  await client.close();
};

export const getCollection = <T extends Document>(
  name: string
): Collection<T> => database.collection<T>(name);

export default connectDB;

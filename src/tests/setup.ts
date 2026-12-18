import { closeDB, connectDB, getDB } from "../database";

beforeAll(async () => {
  process.env.MONGODB_URI =
    process.env.MONGODB_URI_TEST ||
    "mongodb://127.0.0.1:27017/greenbasket_test";
  await connectDB();
});

afterAll(async () => {
  await closeDB();
});

beforeEach(async () => {
  const collections = await getDB().listCollections().toArray();
  for (const { name } of collections) {
    await getDB().collection(name).deleteMany({});
  }
});
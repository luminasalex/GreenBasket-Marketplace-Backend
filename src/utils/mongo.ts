import { ObjectId } from "mongodb";

export const toObjectId = (id: string): ObjectId => new ObjectId(id);

export const withTimestamps = <T extends object>(document: T) => {
  const now = new Date();
  return { ...document, createdAt: now, updatedAt: now };
};

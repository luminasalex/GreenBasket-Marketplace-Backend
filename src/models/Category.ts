import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface ICategory extends Document {
  _id?: ObjectId;
  name: string;
  description?: string;
  slug: string;
  parentId?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const Category = getCollection<ICategory>("categories");
export default Category;

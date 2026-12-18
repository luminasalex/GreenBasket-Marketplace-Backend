import { Document, Schema, model, models } from "mongoose";

export interface ICategory extends Document {
  name: string;
  description?: string;
  slug: string;
  parentId?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Schema definition
const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      maxlength: [50, "Category name must be at most 50 characters"],
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, "Description must be at most 200 characters"],
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      unique: true,
    },
    parentId: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Index for slug and parent
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ parentId: 1 });

// Static method to find active categories
categorySchema.statics.findActive = function () {
  return this.find({ isActive: true });
};

// Static method to find root categories (no parent)
categorySchema.statics.findRoots = function () {
  return this.find({ parentId: null, isActive: true });
};

// Static method to find children of a category
categorySchema.statics.findChildren = function (parentId: string) {
  return this.find({ parentId, isActive: true });
};

const Category = models.Category || model<ICategory>("Category", categorySchema);

export default Category;
export type { ICategory };
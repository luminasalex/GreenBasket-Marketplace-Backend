import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface IDeliveryPartner extends Document {
  _id?: ObjectId;
  user: string;
  status: "available" | "busy" | "offline" | "on-trip";
  currentOrder?: string | null;
  location?: { type: "Point"; coordinates: [number, number] };
  maxDeliveryDistance: number;
  averageRating: number;
  totalDeliveries: number;
  earnings: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DeliveryPartner = getCollection<IDeliveryPartner>("deliverypartners");
export default DeliveryPartner;

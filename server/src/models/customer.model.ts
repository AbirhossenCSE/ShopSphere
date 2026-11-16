import mongoose, { Document, Schema, Model } from 'mongoose';
import { MembershipTier } from '@shopsphere/shared';

export interface ICustomer extends Document {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  points: number;
  totalSpent: number;
  visitCount: number;
  tier: MembershipTier;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Customer phone number is required'],
      trim: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      type: String,
      trim: true,
    },
    points: {
      type: Number,
      default: 0,
      min: [0, 'Points cannot be negative'],
    },
    totalSpent: {
      type: Number,
      default: 0,
      min: [0, 'Total spent cannot be negative'],
    },
    visitCount: {
      type: Number,
      default: 0,
      min: [0, 'Visit count cannot be negative'],
    },
    tier: {
      type: String,
      enum: ['regular', 'silver', 'gold', 'platinum'],
      default: 'regular',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Helper function to calculate membership tier based on total spent
export function calculateTier(totalSpent: number): MembershipTier {
  if (totalSpent >= 50000) return 'platinum';
  if (totalSpent >= 20000) return 'gold';
  if (totalSpent >= 5000) return 'silver';
  return 'regular';
}

export const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', customerSchema);

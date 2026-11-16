import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { ProductUnit } from '@shopsphere/shared';

export interface IProduct extends Document {
  name: string;
  sku: string;
  brand?: string;
  category: Types.ObjectId;
  unit: ProductUnit;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  batchNo?: string;
  mfgDate?: Date;
  expDate?: Date;
  shelfLocation?: string;
  description?: string;
  isClearance: boolean;
  clearanceDiscountPercent?: number;
  clearancePrice?: number;
  clearanceReason?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      index: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU or Barcode is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    brand: {
      type: String,
      trim: true,
      index: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    unit: {
      type: String,
      enum: ['pcs', 'kg', 'litre', 'packet', 'gm', 'box'],
      default: 'pcs',
      required: true,
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase cost is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    minStock: {
      type: Number,
      default: 5,
      min: [0, 'Minimum stock level cannot be negative'],
    },
    batchNo: {
      type: String,
      trim: true,
    },
    mfgDate: {
      type: Date,
    },
    expDate: {
      type: Date,
      index: true,
    },
    shelfLocation: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    isClearance: {
      type: Boolean,
      default: false,
      index: true,
    },
    clearanceDiscountPercent: {
      type: Number,
      min: 0,
      max: 100,
    },
    clearancePrice: {
      type: Number,
      min: 0,
    },
    clearanceReason: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for fast product listing, low stock alerts and searching
productSchema.index({ name: 'text', sku: 'text' });
productSchema.index({ category: 1, stock: 1 });
productSchema.index({ stock: 1, minStock: 1 });

export const Product: Model<IProduct> = mongoose.model<IProduct>('Product', productSchema);


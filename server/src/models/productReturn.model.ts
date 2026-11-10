import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { ProductReturnType, ReturnCondition } from '@shopsphere/shared';

export interface IProductReturn extends Document {
  returnType: ProductReturnType;
  product: Types.ObjectId;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  invoiceNo?: string;
  customerPhone?: string;
  supplier?: Types.ObjectId;
  supplierName?: string;
  batchNo?: string;
  expiryDate?: Date;
  reason: string;
  condition?: ReturnCondition;
  restockedToInventory: boolean;
  handledBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const productReturnSchema = new Schema<IProductReturn>(
  {
    returnType: {
      type: String,
      enum: ['customer_return', 'supplier_return'],
      required: [true, 'Return type is required'],
      index: true,
    },
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
      index: true,
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      trim: true,
      uppercase: true,
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.001, 'Quantity must be positive'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative'],
    },
    invoiceNo: {
      type: String,
      trim: true,
      index: true,
    },
    customerPhone: {
      type: String,
      trim: true,
      index: true,
    },
    supplier: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      index: true,
    },
    supplierName: {
      type: String,
      trim: true,
    },
    batchNo: {
      type: String,
      trim: true,
    },
    expiryDate: {
      type: Date,
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
    },
    condition: {
      type: String,
      enum: ['resellable', 'damaged', 'expired'],
      default: 'resellable',
    },
    restockedToInventory: {
      type: Boolean,
      default: false,
    },
    handledBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Handler user is required'],
    },
  },
  {
    timestamps: true,
  }
);

productReturnSchema.index({ createdAt: -1 });
productReturnSchema.index({ returnType: 1, createdAt: -1 });

export const ProductReturn: Model<IProductReturn> = mongoose.model<IProductReturn>(
  'ProductReturn',
  productReturnSchema
);


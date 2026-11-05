import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { PurchaseOrderStatus } from '@shopsphere/shared';

export interface IPurchaseOrderItem {
  product: Types.ObjectId;
  productName: string;
  qtyOrdered: number;
  qtyReceived: number;
  unitCost: number;
  totalCost: number;
}

export interface IPurchaseOrder extends Document {
  poNumber: string;
  supplier: Types.ObjectId;
  items: IPurchaseOrderItem[];
  status: PurchaseOrderStatus;
  totalAmount: number;
  notes?: string;
  createdBy: Types.ObjectId;
  orderedAt?: Date;
  receivedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const purchaseOrderItemSchema = new Schema<IPurchaseOrderItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    qtyOrdered: {
      type: Number,
      required: true,
      min: [0.001, 'Quantity ordered must be greater than 0'],
    },
    qtyReceived: {
      type: Number,
      default: 0,
      min: [0, 'Quantity received cannot be negative'],
    },
    unitCost: {
      type: Number,
      required: true,
      min: [0, 'Unit cost cannot be negative'],
    },
    totalCost: {
      type: Number,
      required: true,
      min: [0, 'Total cost cannot be negative'],
    },
  },
  { _id: false }
);

const purchaseOrderSchema = new Schema<IPurchaseOrder>(
  {
    poNumber: {
      type: String,
      required: [true, 'Purchase order number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    supplier: {
      type: Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Supplier is required'],
      index: true,
    },
    items: {
      type: [purchaseOrderItemSchema],
      required: true,
      validate: [
        (items: IPurchaseOrderItem[]) => items.length > 0,
        'Purchase order must have at least one product item',
      ],
    },
    status: {
      type: String,
      enum: ['draft', 'ordered', 'partially_received', 'received', 'cancelled'],
      default: 'ordered',
      required: true,
      index: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderedAt: {
      type: Date,
      default: Date.now,
    },
    receivedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

purchaseOrderSchema.index({ status: 1, supplier: 1 });
purchaseOrderSchema.index({ createdAt: -1 });

export const PurchaseOrder: Model<IPurchaseOrder> = mongoose.model<IPurchaseOrder>(
  'PurchaseOrder',
  purchaseOrderSchema
);

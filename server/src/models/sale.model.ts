import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { PaymentMethod, SaleStatus } from '@shopsphere/shared';

export interface ISaleItemSnapshot {
  product: Types.ObjectId;
  name: string;
  sku: string;
  unit: string;
  qty: number;
  unitPrice: number; // Snapshot of selling price at sale time
  unitCost: number; // Snapshot of purchase price at sale time (used for real profit calculation)
  subtotal: number;
  returnedQty?: number;
}

export interface ISaleReturnHistory {
  returnDocId?: Types.ObjectId;
  productId: Types.ObjectId;
  productName: string;
  qty: number;
  unitPrice: number;
  refundAmount: number;
  reason: string;
  condition?: string;
  restockedToInventory: boolean;
  returnedAt: Date;
  handledBy?: Types.ObjectId;
}

export interface ISale extends Document {
  invoiceNo: string;
  salesman: Types.ObjectId;
  customer?: Types.ObjectId;
  customerPhone?: string;
  customerName?: string;
  items: ISaleItemSnapshot[];
  subtotal: number;
  discount: number;
  discountType?: 'flat' | 'percent';
  discountValue?: number;
  pointsEarned?: number;
  pointsRedeemed?: number;
  pointsDiscount?: number;
  customerPointsBalance?: number;
  total: number;
  refundedAmount?: number;
  returnsHistory?: ISaleReturnHistory[];
  paymentMethod: PaymentMethod;
  paidAmount: number;
  changeAmount: number;
  status: SaleStatus;
  voidReason?: string;
  voidedAt?: Date;
  voidedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const saleItemSnapshotSchema = new Schema<ISaleItemSnapshot>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'Product SKU is required'],
      trim: true,
      uppercase: true,
    },
    unit: {
      type: String,
      required: [true, 'Product unit is required'],
      trim: true,
    },
    qty: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.001, 'Quantity must be greater than 0'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'Selling unit price snapshot is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    unitCost: {
      type: Number,
      required: [true, 'Purchase unit cost snapshot is required'],
      min: [0, 'Unit cost cannot be negative'],
    },
    subtotal: {
      type: Number,
      required: [true, 'Line subtotal is required'],
      min: [0, 'Subtotal cannot be negative'],
    },
    returnedQty: {
      type: Number,
      default: 0,
      min: [0, 'Returned quantity cannot be negative'],
    },
  },
  { _id: false }
);

const saleSchema = new Schema<ISale>(
  {
    invoiceNo: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    salesman: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Salesman reference is required'],
      index: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      index: true,
    },
    customerPhone: {
      type: String,
      trim: true,
      index: true,
    },
    customerName: {
      type: String,
      trim: true,
    },
    items: {
      type: [saleItemSnapshotSchema],
      required: [true, 'Sale must contain at least one item'],
      validate: {
        validator: (v: ISaleItemSnapshot[]) => Array.isArray(v) && v.length > 0,
        message: 'Sale must have at least one product item',
      },
    },
    subtotal: {
      type: Number,
      required: [true, 'Subtotal is required'],
      min: [0, 'Subtotal cannot be negative'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    discountType: {
      type: String,
      enum: ['flat', 'percent'],
      default: 'flat',
    },
    discountValue: {
      type: Number,
      default: 0,
      min: [0, 'Discount value cannot be negative'],
    },
    pointsEarned: {
      type: Number,
      default: 0,
      min: [0, 'Points earned cannot be negative'],
    },
    pointsRedeemed: {
      type: Number,
      default: 0,
      min: [0, 'Points redeemed cannot be negative'],
    },
    pointsDiscount: {
      type: Number,
      default: 0,
      min: [0, 'Points discount cannot be negative'],
    },
    customerPointsBalance: {
      type: Number,
      default: 0,
      min: [0, 'Customer points balance cannot be negative'],
    },
    total: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total cannot be negative'],
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'bkash', 'nagad'],
      required: [true, 'Payment method is required'],
      default: 'cash',
      index: true,
    },
    paidAmount: {
      type: Number,
      required: [true, 'Paid amount is required'],
      min: [0, 'Paid amount cannot be negative'],
    },
    changeAmount: {
      type: Number,
      default: 0,
      min: [0, 'Change amount cannot be negative'],
    },
    refundedAmount: {
      type: Number,
      default: 0,
      min: [0, 'Refunded amount cannot be negative'],
    },
    returnsHistory: [
      {
        returnDocId: { type: Schema.Types.ObjectId, ref: 'ProductReturn' },
        productId: { type: Schema.Types.ObjectId, ref: 'Product' },
        productName: String,
        qty: Number,
        unitPrice: Number,
        refundAmount: Number,
        reason: String,
        condition: String,
        restockedToInventory: Boolean,
        returnedAt: { type: Date, default: Date.now },
        handledBy: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    status: {
      type: String,
      enum: ['completed', 'partially_returned', 'voided'],
      default: 'completed',
      index: true,
    },
    voidReason: {
      type: String,
      trim: true,
    },
    voidedAt: {
      type: Date,
    },
    voidedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for fast reporting and history lookups
saleSchema.index({ createdAt: -1 });
saleSchema.index({ salesman: 1, createdAt: -1 });
saleSchema.index({ status: 1, createdAt: -1 });

export const Sale: Model<ISale> = mongoose.model<ISale>('Sale', saleSchema);


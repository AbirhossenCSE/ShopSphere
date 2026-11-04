import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { StockMovementType } from '@shopsphere/shared';

export interface IStockMovement extends Document {
  product: Types.ObjectId;
  type: StockMovementType;
  qtyChange: number;
  balanceAfter: number;
  refId?: string;
  reason?: string;
  user: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const stockMovementSchema = new Schema<IStockMovement>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
      index: true,
    },
    type: {
      type: String,
      enum: ['sale', 'purchase', 'adjustment', 'void'],
      required: [true, 'Movement type is required'],
      index: true,
    },
    qtyChange: {
      type: Number,
      required: [true, 'Quantity change is required'],
    },
    balanceAfter: {
      type: Number,
      required: [true, 'Balance after is required'],
    },
    refId: {
      type: String,
      trim: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User who initiated this movement is required'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ createdAt: -1 });

export const StockMovement: Model<IStockMovement> = mongoose.model<IStockMovement>(
  'StockMovement',
  stockMovementSchema
);


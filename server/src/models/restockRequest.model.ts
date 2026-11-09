import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { RestockRequestStatus, RestockRequestPriority } from '@shopsphere/shared';

export interface IRestockRequest extends Document {
  product: Types.ObjectId;
  requestedQty: number;
  priority: RestockRequestPriority;
  reason?: string;
  status: RestockRequestStatus;
  requestedBy: Types.ObjectId;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  ownerNotes?: string;
  fulfilledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const restockRequestSchema = new Schema<IRestockRequest>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
      index: true,
    },
    requestedQty: {
      type: Number,
      required: [true, 'Requested quantity is required'],
      min: [1, 'Requested quantity must be at least 1'],
    },
    priority: {
      type: String,
      enum: ['normal', 'urgent'],
      default: 'normal',
      index: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'fulfilled', 'cancelled'],
      default: 'pending',
      index: true,
    },
    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Staff requester reference is required'],
      index: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    ownerNotes: {
      type: String,
      trim: true,
    },
    fulfilledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

restockRequestSchema.index({ createdAt: -1 });
restockRequestSchema.index({ status: 1, createdAt: -1 });

export const RestockRequest: Model<IRestockRequest> = mongoose.model<IRestockRequest>(
  'RestockRequest',
  restockRequestSchema
);


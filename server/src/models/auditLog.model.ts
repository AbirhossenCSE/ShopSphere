import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { AuditAction } from '@shopsphere/shared';

export interface IAuditLog extends Document {
  user: Types.ObjectId;
  action: AuditAction;
  entity: string;
  entityId: string;
  before?: any;
  after?: any;
  details?: string;
  createdAt: Date;
  updatedAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    action: {
      type: String,
      enum: [
        'PRICE_CHANGE',
        'STOCK_ADJUSTMENT',
        'SALE_VOIDED',
        'STAFF_STATUS_CHANGE',
        'PURCHASE_RECEIVED',
        'PROFILE_UPDATED',
        'RESTOCK_REQUEST',
        'STORE_SETTINGS_UPDATED',
        'CLEARANCE_SALE_APPLIED',
        'CLEARANCE_SALE_REMOVED',
      ],
      required: [true, 'Audit action is required'],
      index: true,
    },
    entity: {
      type: String,
      required: [true, 'Target entity is required'],
      index: true,
    },
    entityId: {
      type: String,
      required: [true, 'Entity ID is required'],
      index: true,
    },
    before: {
      type: Schema.Types.Mixed,
    },
    after: {
      type: Schema.Types.Mixed,
    },
    details: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ entity: 1, entityId: 1 });

export const AuditLog: Model<IAuditLog> = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);


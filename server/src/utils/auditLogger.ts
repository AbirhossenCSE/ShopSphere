import { Types } from 'mongoose';
import { AuditLog } from '../models/auditLog.model';
import { AuditAction } from '@shopsphere/shared';

export interface LogAuditParams {
  user: Types.ObjectId | string;
  action: AuditAction;
  entity: string;
  entityId: string;
  before?: any;
  after?: any;
  details?: string;
  session?: any;
}

export async function logAudit(params: LogAuditParams): Promise<void> {
  try {
    const doc = {
      user: params.user,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      before: params.before,
      after: params.after,
      details: params.details,
    };

    if (params.session) {
      await AuditLog.create([doc], { session: params.session });
    } else {
      await AuditLog.create(doc);
    }
  } catch (error) {
    console.error('[AuditLogger Error]: Failed to create audit log', error);
  }
}


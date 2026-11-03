import { UserDto } from './user';

export type AuditAction =
  | 'PRICE_CHANGE'
  | 'STOCK_ADJUSTMENT'
  | 'SALE_VOIDED'
  | 'STAFF_STATUS_CHANGE'
  | 'PURCHASE_RECEIVED';

export interface AuditLogDto {
  _id: string;
  user: UserDto | string;
  action: AuditAction;
  entity: string; // e.g. 'Product', 'Sale', 'User'
  entityId: string;
  before?: any;
  after?: any;
  details?: string;
  createdAt: string;
}


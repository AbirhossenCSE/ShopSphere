import { UserDto } from './user';

export type AuditAction =
  | 'PRICE_CHANGE'
  | 'STOCK_ADJUSTMENT'
  | 'SALE_VOIDED'
  | 'STAFF_STATUS_CHANGE'
  | 'PURCHASE_RECEIVED'
  | 'PROFILE_UPDATED'
  | 'STORE_SETTINGS_UPDATED'
  | 'RESTOCK_REQUEST';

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


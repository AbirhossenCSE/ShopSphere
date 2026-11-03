import { ProductDto } from './product';
import { UserDto } from './user';

export type StockMovementType = 'sale' | 'purchase' | 'adjustment' | 'void';

export interface StockMovementDto {
  _id: string;
  product: ProductDto | string;
  type: StockMovementType;
  qtyChange: number; // e.g. -2 for sale, +10 for purchase, -1 for damaged
  balanceAfter: number;
  refId?: string; // invoiceId or purchaseOrderId
  reason?: string;
  user: UserDto | string;
  createdAt: string;
}

export interface ManualStockAdjustmentInput {
  productId: string;
  qtyChange: number; // positive or negative
  reason: string; // Mandatory explanation e.g. "expired", "damaged", "stock count audit"
}


import { UserDto } from './user';
import { ProductDto } from './product';

export type PaymentMethod = 'cash' | 'card' | 'bkash' | 'nagad';

export type SaleStatus = 'completed' | 'partially_returned' | 'voided';

export interface SaleItemSnapshot {
  product: ProductDto | string;
  name: string;
  sku: string;
  unit: string;
  qty: number;
  unitPrice: number; // Selling price at sale time
  unitCost: number; // Purchase cost at sale time (used for real profit calculation)
  subtotal: number;
  returnedQty?: number; // Quantity already returned by customer
}

export interface SaleReturnHistoryItem {
  returnDocId?: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  refundAmount: number;
  reason: string;
  condition?: 'resellable' | 'damaged' | 'expired';
  restockedToInventory: boolean;
  returnedAt: string;
  handledBy?: UserDto | string;
}

export interface SaleDto {
  _id: string;
  invoiceNo: string;
  salesman: UserDto | string;
  customer?: string | any;
  customerId?: string;
  customerPhone?: string;
  customerName?: string;
  items: SaleItemSnapshot[];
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
  returnsHistory?: SaleReturnHistoryItem[];
  paymentMethod: PaymentMethod;
  paidAmount: number;
  changeAmount: number;
  status: SaleStatus;
  voidReason?: string;
  voidedAt?: string;
  voidedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSaleItemInput {
  productId: string;
  qty: number;
}

export interface CreateSaleInput {
  items: CreateSaleItemInput[];
  customerId?: string;
  customerPhone?: string;
  customerName?: string;
  discount?: number;
  discountType?: 'flat' | 'percent';
  discountValue?: number;
  pointsRedeemed?: number;
  paymentMethod: PaymentMethod;
  paidAmount: number;
}

export interface ProcessSaleReturnItemInput {
  productId: string;
  quantity: number;
  reason?: string;
  condition?: 'resellable' | 'damaged' | 'expired';
  restockToInventory?: boolean;
}

export interface ProcessSaleReturnInput {
  items: ProcessSaleReturnItemInput[];
  reason: string;
  refundMethod?: PaymentMethod;
}

export interface VoidSaleInput {
  reason: string;
}


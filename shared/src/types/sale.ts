import { UserDto } from './user';
import { ProductDto } from './product';

export type PaymentMethod = 'cash' | 'card' | 'bkash' | 'nagad';

export type SaleStatus = 'completed' | 'voided';

export interface SaleItemSnapshot {
  product: ProductDto | string;
  name: string;
  sku: string;
  unit: string;
  qty: number;
  unitPrice: number; // Selling price at sale time
  unitCost: number; // Purchase cost at sale time (used for real profit calculation)
  subtotal: number;
}

export interface SaleDto {
  _id: string;
  invoiceNo: string;
  salesman: UserDto | string;
  customerPhone?: string;
  customerName?: string;
  items: SaleItemSnapshot[];
  subtotal: number;
  discount: number;
  discountType?: 'flat' | 'percent';
  discountValue?: number;
  total: number;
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
  customerPhone?: string;
  customerName?: string;
  discount?: number;
  discountType?: 'flat' | 'percent';
  discountValue?: number;
  paymentMethod: PaymentMethod;
  paidAmount: number;
}

export interface VoidSaleInput {
  reason: string;
}


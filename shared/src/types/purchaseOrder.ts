import { SupplierDto } from './supplier';
import { ProductDto } from './product';

export type PurchaseOrderStatus =
  | 'draft'
  | 'ordered'
  | 'partially_received'
  | 'received'
  | 'cancelled';

export interface PurchaseOrderItem {
  product: ProductDto | string;
  productName: string;
  qtyOrdered: number;
  qtyReceived: number;
  unitCost: number;
  totalCost: number;
}

export interface PurchaseOrderDto {
  _id: string;
  poNumber: string;
  supplier: SupplierDto | string;
  items: PurchaseOrderItem[];
  status: PurchaseOrderStatus;
  totalAmount: number;
  notes?: string;
  createdBy: string;
  orderedAt?: string;
  receivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePurchaseOrderItemInput {
  productId: string;
  qtyOrdered: number;
  unitCost: number;
}

export interface CreatePurchaseOrderInput {
  supplierId: string;
  items: CreatePurchaseOrderItemInput[];
  notes?: string;
}

export interface ReceivePurchaseOrderItemInput {
  productId: string;
  qtyReceived: number;
  newUnitCost?: number;
  batchNo?: string;
  mfgDate?: string;
  expDate?: string;
}

export interface ReceivePurchaseOrderInput {
  items: ReceivePurchaseOrderItemInput[];
}


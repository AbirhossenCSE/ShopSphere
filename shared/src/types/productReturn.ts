export type ProductReturnType = 'customer_return' | 'supplier_return';
export type ReturnCondition = 'resellable' | 'damaged' | 'expired';

export interface ProductReturnDto {
  _id: string;
  returnType: ProductReturnType;
  product: {
    _id: string;
    name: string;
    sku: string;
    unit: string;
  } | string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  invoiceNo?: string;
  customerPhone?: string;
  supplier?: {
    _id: string;
    name: string;
    phone?: string;
  } | string;
  supplierName?: string;
  batchNo?: string;
  expiryDate?: string;
  reason: string;
  condition?: ReturnCondition;
  restockedToInventory: boolean;
  handledBy: {
    _id: string;
    name: string;
  } | string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductReturnInput {
  returnType: ProductReturnType;
  productId: string;
  quantity: number;
  unitPrice?: number;
  totalAmount?: number;
  invoiceNo?: string;
  customerPhone?: string;
  supplierId?: string;
  supplierName?: string;
  batchNo?: string;
  expiryDate?: string;
  reason: string;
  condition?: ReturnCondition;
  restockToInventory?: boolean;
}


import { CategoryDto } from './category';

export type ProductUnit = 'pcs' | 'kg' | 'litre' | 'packet' | 'gm' | 'box';

export interface ProductDto {
  _id: string;
  name: string;
  sku: string; // Barcode or SKU
  brand?: string; // Company / Brand Name e.g. Pran, Unilever, Square, ACI, Fresh
  category: CategoryDto | string;
  unit: ProductUnit;
  purchasePrice?: number; // Only returned to Owner
  sellingPrice: number;
  stock: number;
  minStock: number;
  batchNo?: string; // Manufacturing Batch or Lot Number
  mfgDate?: string; // Manufacturing / Packaging Date
  expDate?: string; // Expiry Date (Critical for grocery & beverages)
  shelfLocation?: string; // Shelf, Rack, or Aisle placement e.g. "Rack A-2"
  description?: string; // Optional description or storage notes
  isClearance?: boolean; // True if product is marked for Clearance Sale
  clearanceDiscountPercent?: number; // e.g. 20 for 20% discount
  clearancePrice?: number; // Discounted clearance selling price
  clearanceReason?: string; // e.g. "Expiring in 7 days"
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  sku: string;
  brand?: string;
  category: string;
  unit: ProductUnit;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  batchNo?: string;
  mfgDate?: string;
  expDate?: string;
  shelfLocation?: string;
  description?: string;
  isClearance?: boolean;
  clearanceDiscountPercent?: number;
  clearancePrice?: number;
  clearanceReason?: string;
}

export interface UpdateProductInput {
  name?: string;
  sku?: string;
  brand?: string;
  category?: string;
  unit?: ProductUnit;
  purchasePrice?: number;
  sellingPrice?: number;
  stock?: number;
  minStock?: number;
  batchNo?: string;
  mfgDate?: string;
  expDate?: string;
  shelfLocation?: string;
  description?: string;
  isClearance?: boolean;
  clearanceDiscountPercent?: number;
  clearancePrice?: number;
  clearanceReason?: string;
  isActive?: boolean;
}

export type ExpiryWindow = 'all' | 'expired' | '7' | '15' | '30';
export type ExpiryStatus = 'expired' | 'within_7_days' | 'within_15_days' | 'within_30_days' | 'safe';

export interface ExpiryAlertItemDto {
  _id: string;
  name: string;
  sku: string;
  brand?: string;
  category: { _id: string; name: string } | string;
  unit: ProductUnit;
  stock: number;
  minStock: number;
  sellingPrice: number;
  purchasePrice?: number;
  expDate: string;
  mfgDate?: string;
  batchNo?: string;
  shelfLocation?: string;
  daysRemaining: number;
  status: ExpiryStatus;
  isClearance?: boolean;
  clearanceDiscountPercent?: number;
  clearancePrice?: number;
  clearanceReason?: string;
  stockValueAtRisk: number;
}

export interface ExpiryAlertsSummaryDto {
  totalExpiring: number;
  expiredCount: number;
  within7DaysCount: number;
  within15DaysCount: number;
  within30DaysCount: number;
  activeClearanceCount: number;
  totalStockValueAtRisk: number;
  items: ExpiryAlertItemDto[];
}

export interface SetClearanceInput {
  isClearance: boolean;
  clearanceDiscountPercent?: number;
  clearancePrice?: number;
  clearanceReason?: string;
}

export interface ProductFilterQuery {
  page?: number;
  limit?: number;
  category?: string;
  stockStatus?: 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
  expiryStatus?: 'all' | 'expired' | 'within_7_days' | 'within_15_days' | 'within_30_days' | 'clearance';
  q?: string;
  sort?: 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc' | 'exp_asc' | 'exp_desc';
}


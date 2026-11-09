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
  isActive?: boolean;
}

export interface ProductFilterQuery {
  page?: number;
  limit?: number;
  category?: string;
  stockStatus?: 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
  q?: string;
  sort?: 'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc';
}


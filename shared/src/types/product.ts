import { CategoryDto } from './category';

export type ProductUnit = 'pcs' | 'kg' | 'litre' | 'packet' | 'gm' | 'box';

export interface ProductDto {
  _id: string;
  name: string;
  sku: string; // Barcode or SKU
  category: CategoryDto | string;
  unit: ProductUnit;
  purchasePrice?: number; // Only returned to Owner
  sellingPrice: number;
  stock: number;
  minStock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  sku: string;
  category: string;
  unit: ProductUnit;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
}

export interface UpdateProductInput {
  name?: string;
  sku?: string;
  category?: string;
  unit?: ProductUnit;
  purchasePrice?: number;
  sellingPrice?: number;
  stock?: number;
  minStock?: number;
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


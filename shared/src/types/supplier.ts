export interface SupplierDto {
  _id: string;
  name: string;
  phone: string;
  address?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateSupplierInput {
  name: string;
  phone: string;
  address?: string;
  notes?: string;
}


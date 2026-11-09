export interface SupplierDto {
  _id: string;
  name: string;
  phone: string;
  altPhone?: string;
  contactPerson?: string;
  contactDesignation?: string;
  email?: string;
  address?: string;
  city?: string;
  tradeLicense?: string;
  suppliedBrands?: string;
  paymentTerms?: string;
  bankInfo?: string;
  status?: 'active' | 'inactive';
  notes?: string;
  totalOrders?: number;
  totalSpend?: number;
  lastOrderDate?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateSupplierInput {
  name: string;
  phone: string;
  altPhone?: string;
  contactPerson?: string;
  contactDesignation?: string;
  email?: string;
  address?: string;
  city?: string;
  tradeLicense?: string;
  suppliedBrands?: string;
  paymentTerms?: string;
  bankInfo?: string;
  status?: 'active' | 'inactive';
  notes?: string;
}

export interface UpdateSupplierInput {
  name?: string;
  phone?: string;
  altPhone?: string;
  contactPerson?: string;
  contactDesignation?: string;
  email?: string;
  address?: string;
  city?: string;
  tradeLicense?: string;
  suppliedBrands?: string;
  paymentTerms?: string;
  bankInfo?: string;
  status?: 'active' | 'inactive';
  notes?: string;
}


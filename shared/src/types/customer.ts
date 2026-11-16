export type MembershipTier = 'regular' | 'silver' | 'gold' | 'platinum';

export interface CustomerDto {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  points: number;
  totalSpent: number;
  visitCount: number;
  tier: MembershipTier;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface UpdateCustomerInput {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  tier?: MembershipTier;
}

export interface CustomerQueryFilters {
  search?: string;
  tier?: MembershipTier;
  page?: number;
  limit?: number;
}

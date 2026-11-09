import { ProductDto } from './product';
import { UserDto } from './user';

export type RestockRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'fulfilled'
  | 'cancelled';

export type RestockRequestPriority = 'normal' | 'urgent';

export interface RestockRequestDto {
  _id: string;
  product: ProductDto;
  requestedQty: number;
  priority: RestockRequestPriority;
  reason?: string;
  status: RestockRequestStatus;
  requestedBy: UserDto;
  reviewedBy?: UserDto;
  reviewedAt?: string;
  ownerNotes?: string;
  fulfilledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRestockRequestInput {
  productId: string;
  requestedQty: number;
  priority?: RestockRequestPriority;
  reason?: string;
}

export interface ReviewRestockRequestInput {
  status: 'approved' | 'rejected';
  ownerNotes?: string;
}

export interface FulfillRestockRequestInput {
  receivedQty: number;
  unitCost?: number;
  notes?: string;
  batchNo?: string;
  mfgDate?: string;
  expDate?: string;
}


export type UserRole = 'owner' | 'salesman';

export interface SalesmanPerformanceDto {
  totalSalesAmount: number;
  customersHandled: number;
  todaySalesAmount: number;
  todayCustomersHandled: number;
  periodSalesAmount?: number;
  periodCustomersHandled?: number;
  avgBillAmount: number;
  lastActiveAt?: string;
}

export interface UserDto {
  _id: string;
  name: string;
  phone: string;
  email: string; // Used as login username/email
  role: UserRole;
  isActive: boolean;
  performance?: SalesmanPerformanceDto;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: UserDto;
  token: string;
}

export interface CreateSalesmanInput {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export interface UpdateSalesmanInput {
  name?: string;
  phone?: string;
  password?: string;
  isActive?: boolean;
}

export interface UpdateProfileInput {
  name?: string;
  phone?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}


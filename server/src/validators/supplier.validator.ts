import { z } from 'zod';

export const createSupplierSchema = z.object({
  name: z
    .string({ required_error: 'Supplier name is required' })
    .trim()
    .min(2, 'Supplier name must be at least 2 characters long'),
  phone: z
    .string({ required_error: 'Supplier phone number is required' })
    .trim()
    .min(6, 'Supplier phone number must be at least 6 digits'),
  altPhone: z.string().trim().optional(),
  contactPerson: z.string().trim().optional(),
  contactDesignation: z.string().trim().optional(),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  tradeLicense: z.string().trim().optional(),
  suppliedBrands: z.string().trim().optional(),
  paymentTerms: z.string().trim().optional(),
  bankInfo: z.string().trim().optional(),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  notes: z.string().trim().optional(),
});

export const updateSupplierSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().min(6).optional(),
  altPhone: z.string().trim().optional(),
  contactPerson: z.string().trim().optional(),
  contactDesignation: z.string().trim().optional(),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  tradeLicense: z.string().trim().optional(),
  suppliedBrands: z.string().trim().optional(),
  paymentTerms: z.string().trim().optional(),
  bankInfo: z.string().trim().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  notes: z.string().trim().optional(),
});

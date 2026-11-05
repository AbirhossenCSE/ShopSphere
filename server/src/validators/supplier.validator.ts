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
  address: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const updateSupplierSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().min(6).optional(),
  address: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

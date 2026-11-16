import { z } from 'zod';

export const createCustomerSchema = z.object({
  name: z
    .string({ required_error: 'Customer name is required' })
    .trim()
    .min(2, 'Customer name must be at least 2 characters long')
    .max(100, 'Customer name cannot exceed 100 characters'),
  phone: z
    .string({ required_error: 'Customer phone is required' })
    .trim()
    .min(6, 'Phone number must be at least 6 digits')
    .max(20, 'Phone number cannot exceed 20 characters'),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .trim()
    .max(255, 'Address cannot exceed 255 characters')
    .optional()
    .or(z.literal('')),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional()
    .or(z.literal('')),
});

export const updateCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Customer name must be at least 2 characters long')
    .max(100, 'Customer name cannot exceed 100 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .min(6, 'Phone number must be at least 6 digits')
    .max(20, 'Phone number cannot exceed 20 characters')
    .optional(),
  email: z
    .string()
    .trim()
    .email('Invalid email address')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .trim()
    .max(255, 'Address cannot exceed 255 characters')
    .optional()
    .or(z.literal('')),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes cannot exceed 500 characters')
    .optional()
    .or(z.literal('')),
});

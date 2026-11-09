import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email or username is required' })
    .trim()
    .min(1, 'Email or username cannot be empty'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters long'),
});

export const createSalesmanSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters'),
  phone: z
    .string({ required_error: 'Phone number is required' })
    .trim()
    .min(6, 'Phone number must be at least 6 digits'),
  email: z
    .string({ required_error: 'Email or username is required' })
    .trim()
    .min(3, 'Email or username must be at least 3 characters'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters'),
});

export const updateSalesmanSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').optional(),
  phone: z.string().trim().min(6, 'Phone number must be at least 6 digits').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  isActive: z.boolean().optional(),
});

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').optional(),
    phone: z.string().trim().min(6, 'Phone number must be at least 6 digits').optional(),
    email: z.string().trim().min(3, 'Email/username must be at least 3 characters').optional(),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(6, 'New password must be at least 6 characters').optional().or(z.literal('')),
  })
  .refine(
    (data) => {
      if (data.newPassword && data.newPassword.trim().length > 0) {
        return !!data.currentPassword && data.currentPassword.trim().length > 0;
      }
      return true;
    },
    {
      message: 'Current password is required to set a new password',
      path: ['currentPassword'],
    }
  );



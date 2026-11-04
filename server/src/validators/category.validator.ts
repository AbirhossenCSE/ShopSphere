import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z
    .string({ required_error: 'Category name is required' })
    .trim()
    .min(2, 'Category name must be at least 2 characters long'),
  description: z.string().trim().optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters long').optional(),
  description: z.string().trim().optional(),
});


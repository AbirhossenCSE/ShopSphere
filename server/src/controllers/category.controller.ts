import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Category } from '../models/category.model';
import { Product } from '../models/product.model';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator';
import { ApiError } from '../utils/apiError';
import { escapeRegex } from '../utils/sanitize';

export async function getCategories(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { name, description } = createCategorySchema.parse(req.body);

    const escapedName = escapeRegex(name);
    const existing = await Category.findOne({ name: { $regex: `^${escapedName}$`, $options: 'i' } });
    if (existing) {
      throw ApiError.conflict('A category with this name already exists');
    }

    const category = await Category.create({ name, description });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const { name, description } = updateCategorySchema.parse(req.body);

    const category = await Category.findById(id);
    if (!category) {
      throw ApiError.notFound('Category not found');
    }

    if (name && name !== category.name) {
      const escapedName = escapeRegex(name);
      const existing = await Category.findOne({
        _id: { $ne: id },
        name: { $regex: `^${escapedName}$`, $options: 'i' },
      });
      if (existing) {
        throw ApiError.conflict('Another category already uses this name');
      }
      category.name = name;
    }

    if (description !== undefined) {
      category.description = description;
    }

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      throw ApiError.notFound('Category not found');
    }

    // Protect against deleting category that has products
    const productCount = await Product.countDocuments({ category: id });
    if (productCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete category. ${productCount} products are still linked to this category.`
      );
    }

    await Category.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}


import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { User } from '../models/user.model';
import { loginSchema } from '../validators/auth.validator';
import { ApiError } from '../utils/apiError';
import { generateToken } from '../utils/jwt';

export async function login(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = loginSchema.parse(req.body);

    // Search user by email or phone (case-insensitive)
    const user = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { phone: email },
      ],
    });

    if (!user) {
      throw ApiError.unauthorized('Invalid email/phone or password');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email/phone or password');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Your account is deactivated. Please contact the owner.');
    }

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}`,
      data: {
        user,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.status(200).json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
}


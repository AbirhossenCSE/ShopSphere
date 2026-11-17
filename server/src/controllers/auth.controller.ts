import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { User } from '../models/user.model';
import { loginSchema, updateProfileSchema } from '../validators/auth.validator';
import { ApiError } from '../utils/apiError';
import { generateToken } from '../utils/jwt';
import { logAudit } from '../utils/auditLogger';

export async function login(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const rawInput = email.trim();
    const lowerEmail = rawInput.toLowerCase();
    const alternateEmail = lowerEmail.endsWith('@superswart.com')
      ? lowerEmail.replace('@superswart.com', '@shopsphere.com')
      : lowerEmail.endsWith('@shopsphere.com')
      ? lowerEmail.replace('@shopsphere.com', '@superswart.com')
      : lowerEmail;

    // Search user by email or phone (case-insensitive)
    const user = await User.findOne({
      $or: [
        { email: lowerEmail },
        { email: alternateEmail },
        { phone: rawInput },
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

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    const { name, phone, email, currentPassword, newPassword } = updateProfileSchema.parse(req.body);

    const user = await User.findById(req.user._id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const beforeState = {
      name: user.name,
      phone: user.phone,
      email: user.email,
    };

    // If changing email/username, check uniqueness
    if (email && email.toLowerCase() !== user.email) {
      const existing = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: user._id },
      });
      if (existing) {
        throw ApiError.conflict('A user with this email or username already exists');
      }
      user.email = email.toLowerCase();
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;

    // If changing password, verify current password
    let passwordChanged = false;
    if (newPassword && newPassword.trim().length > 0) {
      if (!currentPassword) {
        throw ApiError.badRequest('Current password is required to set a new password');
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        throw ApiError.badRequest('Current password is incorrect');
      }
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(newPassword, salt);
      passwordChanged = true;
    }

    await user.save();

    await logAudit({
      user: user._id,
      action: 'PROFILE_UPDATED',
      entity: 'User',
      entityId: user._id.toString(),
      before: beforeState,
      after: {
        name: user.name,
        phone: user.phone,
        email: user.email,
        passwordChanged,
      },
      details: `User "${user.name}" (${user.role}) updated their profile details${passwordChanged ? ' and changed password' : ''}`,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}



import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { StoreSettings } from '../models/setting.model';
import { ApiError } from '../utils/apiError';
import { logAudit } from '../utils/auditLogger';

// GET /api/settings - Fetch current store settings (Public / Authenticated)
export async function getStoreSettings(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = await StoreSettings.create({
        shopName: 'SuperSwart',
        tagline: 'SuperShop & POS',
        logoUrl: '',
        themeColor: '#10b981',
        presetTheme: 'emerald',
        phone: '+880 1700-000000',
        email: 'contact@superswart.com',
        address: 'Plot 12, Main Road, Mirpur-10, Dhaka',
        receiptFooter: 'Thank you for shopping with us! Please come again.',
        currencySymbol: '৳',
      });
    } else if (settings.shopName === 'ShopSphere') {
      settings.shopName = 'SuperSwart';
      if (settings.email === 'contact@shopsphere.com') {
        settings.email = 'contact@superswart.com';
      }
      await settings.save();
    }

    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
}

// PUT /api/settings - Update store settings (Owner Only)
export async function updateStoreSettings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      shopName,
      tagline,
      logoUrl,
      themeColor,
      presetTheme,
      phone,
      email,
      address,
      receiptFooter,
      currencySymbol,
    } = req.body;

    if (shopName !== undefined && !shopName.trim()) {
      throw ApiError.badRequest('Shop name cannot be empty');
    }

    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = new StoreSettings();
    }

    if (shopName !== undefined) settings.shopName = shopName.trim();
    if (tagline !== undefined) settings.tagline = tagline.trim();
    if (logoUrl !== undefined) settings.logoUrl = logoUrl.trim();
    if (themeColor !== undefined) settings.themeColor = themeColor.trim();
    if (presetTheme !== undefined) settings.presetTheme = presetTheme.trim();
    if (phone !== undefined) settings.phone = phone.trim();
    if (email !== undefined) settings.email = email.trim();
    if (address !== undefined) settings.address = address.trim();
    if (receiptFooter !== undefined) settings.receiptFooter = receiptFooter.trim();
    if (currencySymbol !== undefined) settings.currencySymbol = currencySymbol.trim();

    if (req.user?._id) {
      settings.updatedBy = req.user._id;
    }

    await settings.save();

    await logAudit({
      user: req.user!._id,
      action: 'STORE_SETTINGS_UPDATED',
      entity: 'StoreSettings',
      entityId: settings._id.toString(),
      details: `Updated shop settings: Name="${settings.shopName}", Theme="${settings.presetTheme || settings.themeColor}"`,
    });

    res.status(200).json({
      success: true,
      message: 'Store settings updated successfully',
      data: settings,
    });
  } catch (error) {
    next(error);
  }
}

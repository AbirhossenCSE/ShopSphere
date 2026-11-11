import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IStoreSettings extends Document {
  shopName: string;
  tagline: string;
  logoUrl: string;
  themeColor: string;
  presetTheme: string;
  phone: string;
  email: string;
  address: string;
  receiptFooter: string;
  currencySymbol: string;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const storeSettingsSchema = new Schema<IStoreSettings>(
  {
    shopName: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      default: 'ShopSphere',
    },
    tagline: {
      type: String,
      trim: true,
      default: 'SuperShop & POS',
    },
    logoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    themeColor: {
      type: String,
      trim: true,
      default: '#10b981',
    },
    presetTheme: {
      type: String,
      trim: true,
      default: 'emerald',
    },
    phone: {
      type: String,
      trim: true,
      default: '+880 1700-000000',
    },
    email: {
      type: String,
      trim: true,
      default: 'contact@shopsphere.com',
    },
    address: {
      type: String,
      trim: true,
      default: 'Plot 12, Main Road, Mirpur-10, Dhaka',
    },
    receiptFooter: {
      type: String,
      trim: true,
      default: 'Thank you for shopping with us! Please come again.',
    },
    currencySymbol: {
      type: String,
      trim: true,
      default: '৳',
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

export const StoreSettings: Model<IStoreSettings> = mongoose.model<IStoreSettings>(
  'StoreSettings',
  storeSettingsSchema
);


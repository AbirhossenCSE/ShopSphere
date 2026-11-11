export interface StoreSettingsDto {
  _id?: string;
  shopName: string;
  tagline?: string;
  logoUrl?: string;
  themeColor: string; // Hex color code (e.g. '#10b981')
  presetTheme?: string; // 'emerald' | 'blue' | 'indigo' | 'purple' | 'rose' | 'amber' | 'teal' | 'slate' | 'custom'
  phone?: string;
  email?: string;
  address?: string;
  receiptFooter?: string;
  currencySymbol?: string;
  updatedAt?: string;
}

export interface UpdateStoreSettingsInput {
  shopName?: string;
  tagline?: string;
  logoUrl?: string;
  themeColor?: string;
  presetTheme?: string;
  phone?: string;
  email?: string;
  address?: string;
  receiptFooter?: string;
  currencySymbol?: string;
}


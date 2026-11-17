import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { StoreSettingsDto, UpdateStoreSettingsInput } from '@shopsphere/shared';
import { api } from '../services/api';

export interface ThemePalette {
  name: string;
  label: string;
  primary: string;
  hover: string;
  dark: string;
  light: string;
  soft: string;
  border: string;
  deep: string;
  ring: string;
}

export const THEME_PRESETS: Record<string, ThemePalette> = {
  emerald: {
    name: 'emerald',
    label: 'Emerald Forest',
    primary: '#10b981',
    hover: '#059669',
    dark: '#047857',
    light: '#ecfdf5',
    soft: '#d1fae5',
    border: '#a7f3d0',
    deep: '#065f46',
    ring: 'rgba(16, 185, 129, 0.25)',
  },
  blue: {
    name: 'blue',
    label: 'Ocean Blue',
    primary: '#2563eb',
    hover: '#1d4ed8',
    dark: '#1e40af',
    light: '#eff6ff',
    soft: '#dbeafe',
    border: '#bfdbfe',
    deep: '#1e3a8a',
    ring: 'rgba(37, 99, 235, 0.25)',
  },
  indigo: {
    name: 'indigo',
    label: 'Royal Indigo',
    primary: '#4f46e5',
    hover: '#4338ca',
    dark: '#3730a3',
    light: '#eef2ff',
    soft: '#e0e7ff',
    border: '#c7d2fe',
    deep: '#312e81',
    ring: 'rgba(79, 70, 229, 0.25)',
  },
  purple: {
    name: 'purple',
    label: 'Mystic Violet',
    primary: '#7c3aed',
    hover: '#6d28d9',
    dark: '#5b21b6',
    light: '#f5f3ff',
    soft: '#ede9fe',
    border: '#ddd6fe',
    deep: '#4c1d95',
    ring: 'rgba(124, 58, 237, 0.25)',
  },
  rose: {
    name: 'rose',
    label: 'Ruby Rose',
    primary: '#e11d48',
    hover: '#be123c',
    dark: '#9f1239',
    light: '#fff1f2',
    soft: '#ffe4e6',
    border: '#fecdd3',
    deep: '#881337',
    ring: 'rgba(225, 29, 72, 0.25)',
  },
  amber: {
    name: 'amber',
    label: 'Sunset Amber',
    primary: '#d97706',
    hover: '#b45309',
    dark: '#92400e',
    light: '#fffbeb',
    soft: '#fef3c7',
    border: '#fde68a',
    deep: '#78350f',
    ring: 'rgba(217, 119, 6, 0.25)',
  },
  teal: {
    name: 'teal',
    label: 'Modern Teal',
    primary: '#0d9488',
    hover: '#0f766e',
    dark: '#115e59',
    light: '#f0fdfa',
    soft: '#ccfbf1',
    border: '#99f6e4',
    deep: '#134e4a',
    ring: 'rgba(13, 148, 136, 0.25)',
  },
  slate: {
    name: 'slate',
    label: 'Midnight Slate',
    primary: '#334155',
    hover: '#1e293b',
    dark: '#0f172a',
    light: '#f8fafc',
    soft: '#e2e8f0',
    border: '#cbd5e1',
    deep: '#020617',
    ring: 'rgba(51, 65, 85, 0.25)',
  },
};

// Helper: Hex color manipulation for custom colors
function hexToRgba(hex: string, alpha: number): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 16;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 185;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 129;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function derivePaletteFromHex(hex: string): ThemePalette {
  return {
    name: 'custom',
    label: 'Custom Color',
    primary: hex,
    hover: hex,
    dark: hex,
    light: hexToRgba(hex, 0.08),
    soft: hexToRgba(hex, 0.15),
    border: hexToRgba(hex, 0.3),
    deep: hex,
    ring: hexToRgba(hex, 0.25),
  };
}

const DEFAULT_SETTINGS: StoreSettingsDto = {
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
};

interface StoreSettingsContextType {
  settings: StoreSettingsDto;
  loading: boolean;
  activePalette: ThemePalette;
  updateSettings: (newSettings: UpdateStoreSettingsInput) => Promise<StoreSettingsDto>;
  refreshSettings: () => Promise<void>;
}

const StoreSettingsContext = createContext<StoreSettingsContextType | undefined>(undefined);

export const StoreSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<StoreSettingsDto>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchSettings = async () => {
    try {
      const res = await api.get<{ success: boolean; data: StoreSettingsDto }>('/settings');
      if (res.data?.data) {
        setSettings(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load store settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const activePalette = useMemo(() => {
    if (settings.presetTheme && THEME_PRESETS[settings.presetTheme]) {
      return THEME_PRESETS[settings.presetTheme];
    }
    if (settings.themeColor) {
      // Check if matches any preset primary
      const matched = Object.values(THEME_PRESETS).find(
        (p) => p.primary.toLowerCase() === settings.themeColor.toLowerCase()
      );
      if (matched) return matched;
      return derivePaletteFromHex(settings.themeColor);
    }
    return THEME_PRESETS.emerald;
  }, [settings.presetTheme, settings.themeColor]);

  // Inject dynamic CSS to update the primary website theme
  useEffect(() => {
    let styleEl = document.getElementById('shopsphere-dynamic-theme') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'shopsphere-dynamic-theme';
      document.head.appendChild(styleEl);
    }

    const css = `
      :root {
        --store-primary: ${activePalette.primary};
        --store-hover: ${activePalette.hover};
        --store-dark: ${activePalette.dark};
        --store-light: ${activePalette.light};
        --store-soft: ${activePalette.soft};
        --store-border: ${activePalette.border};
        --store-deep: ${activePalette.deep};
        --store-ring: ${activePalette.ring};
      }

      /* Dynamically override emerald styles across application */
      .bg-emerald-600 { background-color: var(--store-primary) !important; }
      .hover\\:bg-emerald-700:hover { background-color: var(--store-hover) !important; }
      .hover\\:bg-emerald-600:hover { background-color: var(--store-primary) !important; }
      .text-emerald-600 { color: var(--store-primary) !important; }
      .text-emerald-700 { color: var(--store-hover) !important; }
      .text-emerald-800 { color: var(--store-deep) !important; }
      .bg-emerald-50 { background-color: var(--store-light) !important; }
      .hover\\:bg-emerald-50:hover { background-color: var(--store-light) !important; }
      .bg-emerald-100 { background-color: var(--store-soft) !important; }
      .hover\\:bg-emerald-100:hover { background-color: var(--store-soft) !important; }
      .border-emerald-200 { border-color: var(--store-border) !important; }
      .border-emerald-300 { border-color: var(--store-border) !important; }
      .border-emerald-500 { border-color: var(--store-primary) !important; }
      .border-emerald-600 { border-color: var(--store-primary) !important; }
      .focus\\:ring-emerald-500\\/20:focus { --tw-ring-color: var(--store-ring) !important; }
      .focus\\:ring-emerald-500:focus { --tw-ring-color: var(--store-ring) !important; }
      .focus\\:border-emerald-600:focus { border-color: var(--store-primary) !important; }
      .shadow-emerald-600\\/20 { box-shadow: 0 4px 6px -1px var(--store-ring), 0 2px 4px -2px var(--store-ring) !important; }
    `;

    styleEl.innerHTML = css;

    // Update document title
    if (settings.shopName) {
      document.title = `${settings.shopName} - Enterprise POS`;
    }
  }, [activePalette, settings.shopName]);

  const updateSettings = async (newSettings: UpdateStoreSettingsInput): Promise<StoreSettingsDto> => {
    const res = await api.put<{ success: boolean; data: StoreSettingsDto }>('/settings', newSettings);
    const updated = res.data.data;
    setSettings(updated);
    return updated;
  };

  return (
    <StoreSettingsContext.Provider
      value={{
        settings,
        loading,
        activePalette,
        updateSettings,
        refreshSettings: fetchSettings,
      }}
    >
      {children}
    </StoreSettingsContext.Provider>
  );
};

export const useStoreSettings = (): StoreSettingsContextType => {
  const context = useContext(StoreSettingsContext);
  if (!context) {
    throw new Error('useStoreSettings must be used within a StoreSettingsProvider');
  }
  return context;
};


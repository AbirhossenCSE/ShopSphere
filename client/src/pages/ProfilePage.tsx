import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useStoreSettings, THEME_PRESETS } from '../context/StoreSettingsContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageToggle } from '../components/LanguageToggle';
import { api } from '../services/api';
import { UserDto } from '@shopsphere/shared';
import {
  User,
  Mail,
  Phone,
  Lock,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Shield,
  ShoppingCart,
  LayoutDashboard,
  LogOut,
  Sparkles,
  Store,
  Palette,
  Image as ImageIcon,
  MapPin,
  FileText,
  DollarSign,
  Check,
  RotateCcw,
  Crown,
  CheckCircle,
  Globe,
  X,
  Upload,
  Trash2,
  Link2,
  Camera,
} from 'lucide-react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';

function hexToRgba(hex: string, alpha: number): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 16;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 185;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 129;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const ProfilePage: React.FC = () => {
  const { user, isOwner, updateUser, logout } = useAuth();
  const { settings, updateSettings, activePalette } = useStoreSettings();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab state: 'personal' for everyone, 'shop' exclusively for owner
  const initialTab = searchParams.get('tab') === 'shop' && isOwner ? 'shop' : 'personal';
  const [activeTab, setActiveTab] = useState<'personal' | 'shop'>(initialTab);

  // Profile details state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Store settings state (Owner only)
  const [shopName, setShopName] = useState(settings.shopName || '');
  const [tagline, setTagline] = useState(settings.tagline || '');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '');
  const [selectedPreset, setSelectedPreset] = useState(settings.presetTheme || 'emerald');
  const [customColor, setCustomColor] = useState(settings.themeColor || '#10b981');
  const [phoneStore, setPhoneStore] = useState(settings.phone || '');
  const [emailStore, setEmailStore] = useState(settings.email || '');
  const [addressStore, setAddressStore] = useState(settings.address || '');
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter || '');
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol || '৳');
  const [isSavingShop, setIsSavingShop] = useState(false);

  // Image Upload Ref & States
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  // Client-side image processing & automatic optimization
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error(
        language === 'bn'
          ? 'অনুগ্রহ করে একটি ছবি ফাইল (PNG, JPG, SVG, WebP) নির্বাচন করুন'
          : 'Please select an image file (PNG, JPG, SVG, WebP)'
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        language === 'bn'
          ? 'ছবির সাইজ সর্বোচ্চ ৫ মেগাবাইট হতে পারবে'
          : 'Image size cannot exceed 5MB'
      );
      return;
    }

    // SVGs can be loaded directly as Data URL
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) {
          setLogoUrl(result);
          toast.success(
            language === 'bn'
              ? 'লোগো সফলভাবে লোড হয়েছে! "শপ ব্র্যান্ডিং ও থিম সংরক্ষণ করুন" বাটনে চাপুন।'
              : 'Logo loaded! Click Save to apply changes.'
          );
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    // For raster images, resize to max 512x512 via HTML5 Canvas
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const isPng = file.type === 'image/png';
          const optimizedDataUrl = isPng
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.9);
          setLogoUrl(optimizedDataUrl);
          toast.success(
            language === 'bn'
              ? 'লোগো সফলভাবে লোড হয়েছে! "শপ ব্র্যান্ডিং ও থিম সংরক্ষণ করুন" বাটনে চাপুন।'
              : 'Logo loaded! Click Save to apply changes.'
          );
        } else {
          setLogoUrl(rawDataUrl);
        }
      };
      img.onerror = () => {
        setLogoUrl(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleSetDefaultLogo = () => {
    setLogoUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    toast.success(
      language === 'bn'
        ? 'ডিফল্ট লোগো নির্বাচন করা হয়েছে! পরিবর্তন কার্যকর করতে নিচে "সংরক্ষণ করুন" বাটনে ক্লিক করুন।'
        : 'Default logo selected! Click "Save Store Settings" below to apply changes.'
    );
  };

  const handleRemoveLogo = () => {
    setLogoUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    toast.info(
      language === 'bn'
        ? 'কাস্টম লোগো মুছে ফেলা হয়েছে এবং ডিফল্ট লোগো সেট করা হয়েছে।'
        : 'Custom logo removed. Default logo set.'
    );
  };

  // Initialize profile form fields when user loads
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
    }
  }, [user]);

  // Sync shop settings state with loaded settings
  useEffect(() => {
    if (settings) {
      setShopName(settings.shopName || '');
      setTagline(settings.tagline || '');
      setLogoUrl(settings.logoUrl || '');
      setSelectedPreset(settings.presetTheme || 'emerald');
      setCustomColor(settings.themeColor || '#10b981');
      setPhoneStore(settings.phone || '');
      setEmailStore(settings.email || '');
      setAddressStore(settings.address || '');
      setReceiptFooter(settings.receiptFooter || '');
      setCurrencySymbol(settings.currencySymbol || '৳');
    }
  }, [settings]);

  // Handle personal info update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.warning('Please enter your full name', 'Validation Error');
      return;
    }
    if (!phone.trim()) {
      toast.warning('Please enter your phone number', 'Validation Error');
      return;
    }
    if (!email.trim()) {
      toast.warning('Please enter your email or username', 'Validation Error');
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await api.put<{ success: boolean; message: string; data: UserDto }>(
        '/auth/profile',
        {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
        }
      );

      updateUser(res.data.data);
      toast.success('Your profile information has been updated successfully', 'Profile Updated');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to update profile details';
      toast.error(errMsg, 'Update Failed');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle password change
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      toast.warning('Please enter your current password', 'Validation Error');
      return;
    }
    if (newPassword.length < 6) {
      toast.warning('New password must be at least 6 characters long', 'Validation Error');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.warning('New passwords do not match', 'Validation Error');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await api.put('/auth/password', {
        currentPassword,
        newPassword,
      });

      toast.success('Password has been changed successfully. Use it next time you sign in.', 'Password Updated');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to update password. Check current password.';
      toast.error(errMsg, 'Password Change Failed');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  // Reset personal profile changes
  const handleResetProfile = () => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setEmail(user.email || '');
    }
  };

  // Reset store settings
  const handleResetShopSettings = () => {
    setShopName(settings.shopName || '');
    setTagline(settings.tagline || '');
    setLogoUrl(settings.logoUrl || '');
    setSelectedPreset(settings.presetTheme || 'emerald');
    setCustomColor(settings.themeColor || '#10b981');
    setPhoneStore(settings.phone || '');
    setEmailStore(settings.email || '');
    setAddressStore(settings.address || '');
    setReceiptFooter(settings.receiptFooter || '');
    setCurrencySymbol(settings.currencySymbol || '৳');
  };

  // Handle store settings save (Owner only)
  const handleSaveShopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      toast.warning('Shop name cannot be empty', 'Validation Error');
      return;
    }

    setIsSavingShop(true);
    try {
      const chosenColor =
        selectedPreset === 'custom'
          ? customColor
          : THEME_PRESETS[selectedPreset]?.primary || customColor;

      await updateSettings({
        shopName: shopName.trim(),
        tagline: tagline.trim(),
        logoUrl: logoUrl.trim(),
        presetTheme: selectedPreset,
        themeColor: chosenColor,
        phone: phoneStore.trim(),
        email: emailStore.trim(),
        address: addressStore.trim(),
        receiptFooter: receiptFooter.trim(),
        currencySymbol: currencySymbol.trim() || '৳',
      });

      toast.success('Shop identity and theme color updated successfully!', 'Store Settings Saved');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update store settings';
      toast.error(msg, 'Update Failed');
    } finally {
      setIsSavingShop(false);
    }
  };

  const formattedJoinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Recently';

  const hasProfileChanges =
    user &&
    (name.trim() !== user.name ||
      phone.trim() !== user.phone ||
      email.trim() !== user.email);

  const hasShopChanges =
    shopName.trim() !== (settings.shopName || '') ||
    tagline.trim() !== (settings.tagline || '') ||
    logoUrl.trim() !== (settings.logoUrl || '') ||
    selectedPreset !== (settings.presetTheme || 'emerald') ||
    customColor.toLowerCase() !== (settings.themeColor || '#10b981').toLowerCase() ||
    phoneStore.trim() !== (settings.phone || '') ||
    emailStore.trim() !== (settings.email || '') ||
    addressStore.trim() !== (settings.address || '') ||
    receiptFooter.trim() !== (settings.receiptFooter || '') ||
    currencySymbol.trim() !== (settings.currencySymbol || '৳');

  const currentPreviewColor =
    selectedPreset === 'custom'
      ? customColor
      : THEME_PRESETS[selectedPreset]?.primary || '#10b981';

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* 1. Header Banner Showcase */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 p-6 sm:p-8 text-white shadow-xl">
        {/* Background Ambient Glow */}
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-30"
          style={{ backgroundColor: currentPreviewColor }}
        />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Avatar Circle */}
            <div
              className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-black text-3xl shadow-inner flex items-center justify-center flex-shrink-0"
              style={{ color: currentPreviewColor }}
            >
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {user?.name || 'User Profile'}
                </h1>
                {isOwner ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    <Crown className="w-3.5 h-3.5" />
                    SuperShop Owner
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                    <UserCheck className="w-3.5 h-3.5" />
                    POS Salesman
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-400/10 text-emerald-300 border border-emerald-400/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active Account
                </span>
              </div>

              <p className="text-slate-300 text-xs sm:text-sm mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {user?.email}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {user?.phone}
                </span>
                <span className="flex items-center gap-1.5 text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  Member since {formattedJoinedDate}
                </span>
              </p>
            </div>
          </div>

          {/* Quick Action Shortcuts */}
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            {isOwner ? (
              <Link
                to="/"
                className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs backdrop-blur-sm border border-white/15 transition-all"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                <span>Store Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/pos"
                className="flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs backdrop-blur-sm border border-white/15 transition-all"
              >
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                <span>Open POS Counter</span>
              </Link>
            )}

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 text-xs font-semibold transition-all"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4 text-rose-300" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Tab Navigation Switcher */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 pb-3">
        {/* Tab 1: Personal Profile */}
        <button
          onClick={() => {
            setActiveTab('personal');
            setSearchParams({});
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'personal'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <User className="w-4 h-4" />
          <span>{t.profile.personalTab}</span>
        </button>

        {/* Tab 2: Shop Settings & Branding (OWNER ONLY) */}
        {isOwner && (
          <button
            onClick={() => {
              setActiveTab('shop');
              setSearchParams({ tab: 'shop' });
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'shop'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            <Store className="w-4 h-4 text-emerald-600" />
            <span>{t.profile.shopTab}</span>
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 shadow-xs">
              {t.nav.ownerOnly}
            </span>
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* VIEW A: OWNER EXCLUSIVE - SHOP SETTINGS & BRANDING                        */}
      {/* ========================================================================= */}
      {activeTab === 'shop' && isOwner ? (
        <div className="space-y-6">
          {/* Section 1: Live Interactive Store Preview Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-600" />
                  Live Store Branding Preview
                </h3>
                <p className="text-xs text-slate-500">
                  Real-time preview of how your shop name, logo, and theme color look across the system
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  Theme: {selectedPreset === 'custom' ? customColor : THEME_PRESETS[selectedPreset]?.label}
                </span>
                {hasShopChanges && (
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 animate-pulse">
                    Unsaved Preview
                  </span>
                )}
              </div>
            </div>

            {/* Mock Header Banner */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center overflow-hidden shrink-0 ${
                    logoUrl
                      ? 'bg-transparent border border-slate-200/80 shadow-2xs'
                      : 'text-white shadow-md'
                  }`}
                  style={logoUrl ? undefined : { backgroundColor: currentPreviewColor }}
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={shopName}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <Store className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                      {shopName || 'ShopSphere'}
                    </span>
                    <span
                      className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: hexToRgba(currentPreviewColor, 0.15),
                        color: currentPreviewColor,
                      }}
                    >
                      {tagline || 'POS'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>📞 {phoneStore || '+880 1700-000000'}</span>
                    <span>📍 {addressStore || 'Mirpur-10, Dhaka'}</span>
                  </p>
                </div>
              </div>

              {/* Sample Styled Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white shadow-sm flex items-center gap-1.5 cursor-default"
                  style={{ backgroundColor: currentPreviewColor }}
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  New Sale Bill
                </button>
                <div
                  className="px-2.5 py-1.5 rounded-xl text-xs font-bold border"
                  style={{
                    backgroundColor: hexToRgba(currentPreviewColor, 0.08),
                    borderColor: hexToRgba(currentPreviewColor, 0.3),
                    color: currentPreviewColor,
                  }}
                >
                  Active Counter
                </div>
              </div>
            </div>
          </div>

          {/* Form for Shop Details */}
          <form onSubmit={handleSaveShopSettings} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Card 1: Shop Identity & Logo */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center gap-2 text-slate-900">
                  <Store className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold">Shop Identity & Brand Logo</h3>
                </div>

                {/* Shop Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                    <span>Shop / Store Name <span className="text-rose-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. ShopSphere SuperShop"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                    required
                  />
                  <p className="text-[11px] text-slate-400">
                    Appears in header, sidebar, invoices, and customer cash memos.
                  </p>
                </div>

                {/* Shop Tagline / Category */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Shop Slogan / Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Physical Retail & Departmental Store"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                  />
                </div>

                {/* Logo Image Upload & Settings */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t.profile.logoUrlLabel || 'Shop Brand Logo'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowUrlInput(!showUrlInput)}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>
                        {showUrlInput
                          ? (language === 'bn' ? 'ছবি আপলোড অপশন' : 'Upload Image Option')
                          : (t.profile.orUseUrl || 'Or use image URL')}
                      </span>
                    </button>
                  </div>

                  {/* Hidden Native File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png, image/jpeg, image/jpg, image/svg+xml, image/webp"
                    className="hidden"
                    onChange={handleFileInputChange}
                  />

                  {/* Logo Options Container: Custom Logo & Default Logo side-by-side */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Card 1: Custom Brand Logo */}
                    <div
                      className={`rounded-2xl border-2 transition-all flex flex-col justify-between overflow-hidden bg-white p-4 sm:p-5 ${
                        logoUrl
                          ? 'border-emerald-500 shadow-sm ring-4 ring-emerald-500/10'
                          : 'border-slate-200/90 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              logoUrl ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-slate-300'
                            }`}
                          />
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {language === 'bn' ? 'কাস্টম লোগো' : 'Custom Logo'}
                          </span>
                        </div>
                        {logoUrl ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                            <span>{language === 'bn' ? 'সক্রিয়' : 'Active'}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 shrink-0">
                            {language === 'bn' ? 'ঐচ্ছিক' : 'Optional'}
                          </span>
                        )}
                      </div>

                      {/* Card Body - Centered Visual Showcase */}
                      <div className="py-4 flex flex-col items-center justify-center text-center">
                        {logoUrl ? (
                          <div className="relative group mb-2.5">
                            <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center p-2 overflow-hidden">
                              <img
                                src={logoUrl}
                                alt="Shop Logo"
                                className="max-h-full max-w-full object-contain"
                                onError={(e) => {
                                  (e.currentTarget as HTMLElement).style.display = 'none';
                                }}
                              />
                            </div>
                            {/* Floating Remove Button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveLogo();
                              }}
                              className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-white text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 shadow-xs flex items-center justify-center transition-all cursor-pointer"
                              title={language === 'bn' ? 'লোগো মুছে ফেলুন' : 'Remove Logo'}
                            >
                              <X className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            className={`w-20 h-20 mb-2.5 rounded-2xl border-2 border-dashed flex items-center justify-center transition-all cursor-pointer ${
                              isDragging
                                ? 'border-emerald-500 bg-emerald-50 text-emerald-600 scale-105'
                                : 'border-slate-200 hover:border-emerald-500/80 bg-slate-50/70 hover:bg-emerald-50/30 text-slate-400 hover:text-emerald-600'
                            }`}
                          >
                            <Upload className="w-7 h-7" />
                          </div>
                        )}

                        <p className="text-xs font-bold text-slate-800">
                          {logoUrl
                            ? (language === 'bn' ? 'আপলোডকৃত লোগো' : 'Uploaded Custom Logo')
                            : (language === 'bn' ? 'নতুন লোগো যুক্ত করুন' : 'Upload Store Logo')}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 max-w-[210px] leading-tight">
                          {logoUrl
                            ? (language === 'bn'
                                ? 'নতুন ছবি দিলে এটি প্রতিস্থাপন হবে'
                                : 'New upload replaces this image')
                            : (language === 'bn'
                                ? 'বর্গাকার ছবি (PNG, JPG, SVG, WebP)'
                                : 'Square image (PNG, JPG, SVG, WebP)')}
                        </p>
                      </div>

                      {/* Card Footer Actions - Equal 50/50 Grid prevents any overflow */}
                      <div className="pt-3 border-t border-slate-100 w-full min-w-0">
                        {logoUrl ? (
                          <div className="grid grid-cols-2 gap-2 w-full min-w-0">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="w-full py-2 px-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
                            >
                              <Camera className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{language === 'bn' ? 'পরিবর্তন' : 'Change'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveLogo}
                              className="w-full py-2 px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border border-rose-200/80 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
                              title={language === 'bn' ? 'কাস্টম লোগো মুছে ফেলুন' : 'Remove Logo'}
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                              <span className="truncate">{language === 'bn' ? 'মুছুন' : 'Remove'}</span>
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5 shrink-0" />
                            <span>{language === 'bn' ? 'লোগো আপলোড করুন' : 'Upload Image'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Card 2: Default Store Logo */}
                    <div
                      onClick={handleSetDefaultLogo}
                      className={`rounded-2xl border-2 transition-all flex flex-col justify-between overflow-hidden bg-white p-4 sm:p-5 cursor-pointer ${
                        !logoUrl
                          ? 'border-emerald-500 shadow-sm ring-4 ring-emerald-500/10'
                          : 'border-slate-200/90 hover:border-slate-300 shadow-2xs hover:bg-slate-50/40'
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              !logoUrl ? 'bg-emerald-500 ring-2 ring-emerald-500/20' : 'bg-slate-300'
                            }`}
                          />
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {language === 'bn' ? 'ডিফল্ট লোগো' : 'Default Logo'}
                          </span>
                        </div>
                        {!logoUrl ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                            <Check className="w-3 h-3 stroke-[2.5]" />
                            <span>{language === 'bn' ? 'সক্রিয়' : 'Active'}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 shrink-0">
                            {language === 'bn' ? 'নির্বাচন' : 'Select'}
                          </span>
                        )}
                      </div>

                      {/* Card Body - Centered Visual Showcase */}
                      <div className="py-4 flex flex-col items-center justify-center text-center">
                        <div
                          className="w-20 h-20 mb-2.5 rounded-2xl flex items-center justify-center text-white shadow-xs"
                          style={{ backgroundColor: currentPreviewColor || '#10b981' }}
                        >
                          <Store className="w-9 h-9 text-white drop-shadow-sm" />
                        </div>

                        <p className="text-xs font-bold text-slate-800">
                          {language === 'bn' ? 'ShopSphere অফিশিয়াল আইকন' : 'ShopSphere Official Icon'}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 max-w-[210px] leading-tight">
                          {language === 'bn'
                            ? 'ওয়েবসাইট থিম কালারের সাথে ম্যাচ করে'
                            : 'Matches active website theme color'}
                        </p>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="pt-3 border-t border-slate-100 w-full min-w-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetDefaultLogo();
                          }}
                          className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                            !logoUrl
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 cursor-default'
                              : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs cursor-pointer'
                          }`}
                        >
                          {!logoUrl ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>{language === 'bn' ? 'ডিফল্ট সক্রিয় আছে' : 'Default Active'}</span>
                            </>
                          ) : (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{language === 'bn' ? 'ডিফল্ট সেট করুন' : 'Set as Default'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Optional Image URL Input Field */}
                  {showUrlInput && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 animate-in fade-in duration-150">
                      <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                        <Link2 className="w-3 h-3 text-slate-400" />
                        <span>{language === 'bn' ? 'ছবির অনলাইন ওয়েব লিংক (URL)' : 'Online Image Web URL'}</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={logoUrl.startsWith('data:') ? '' : logoUrl}
                          onChange={(e) => setLogoUrl(e.target.value)}
                          placeholder="https://example.com/logo.png"
                          className="flex-1 px-3 py-1.5 bg-white rounded-lg border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                        />
                        {logoUrl && !logoUrl.startsWith('data:') && (
                          <button
                            type="button"
                            onClick={() => setLogoUrl('')}
                            className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Card 2: Website Color Theme */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
                <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-900">
                    <Palette className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-bold">Website Color & Theme</h3>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    Live System-wide
                  </span>
                </div>

                <p className="text-xs text-slate-500">
                  Select a theme color for the entire website (sidebar accents, buttons, cards, and receipts):
                </p>

                {/* 8 Theme Presets Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {Object.entries(THEME_PRESETS).map(([key, preset]) => {
                    const isSelected = selectedPreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setSelectedPreset(key);
                          setCustomColor(preset.primary);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all flex flex-col items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900 text-white shadow-md scale-102'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div
                          className="w-6 h-6 rounded-full shadow-inner flex items-center justify-center text-white"
                          style={{ backgroundColor: preset.primary }}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span className="text-[11px] font-bold text-center leading-tight">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Picker Swatch */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-7 h-7 rounded-xl shadow-xs shrink-0 border border-slate-300"
                      style={{ backgroundColor: customColor }}
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">Custom Hex Color</span>
                      <span className="text-[11px] text-slate-500">Pick any custom HEX branding color</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => {
                        setCustomColor(e.target.value);
                        setSelectedPreset('custom');
                      }}
                      className="w-8 h-8 p-0.5 rounded-lg border border-slate-300 cursor-pointer bg-white"
                    />
                    <input
                      type="text"
                      value={customColor}
                      onChange={(e) => {
                        setCustomColor(e.target.value);
                        setSelectedPreset('custom');
                      }}
                      placeholder="#10b981"
                      className="w-24 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: POS Receipt & Customer Contact Details */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4 lg:col-span-2">
                <div className="pb-3 border-b border-slate-100 flex items-center gap-2 text-slate-900">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-bold">POS Receipt & Contact Information</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Phone */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Hotline / Phone
                    </label>
                    <input
                      type="text"
                      value={phoneStore}
                      onChange={(e) => setPhoneStore(e.target.value)}
                      placeholder="+880 1700-000000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      Store Email
                    </label>
                    <input
                      type="email"
                      value={emailStore}
                      onChange={(e) => setEmailStore(e.target.value)}
                      placeholder="contact@shopsphere.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                    />
                  </div>

                  {/* Currency Symbol */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                      Currency Symbol
                    </label>
                    <input
                      type="text"
                      value={currencySymbol}
                      onChange={(e) => setCurrencySymbol(e.target.value)}
                      placeholder="৳"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    Physical Store Address (Printed on Receipts)
                  </label>
                  <input
                    type="text"
                    value={addressStore}
                    onChange={(e) => setAddressStore(e.target.value)}
                    placeholder="e.g. Plot 12, Main Road, Mirpur-10, Dhaka"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                  />
                </div>

                {/* Receipt Footer Note */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" />
                    Receipt Footer Note
                  </label>
                  <input
                    type="text"
                    value={receiptFooter}
                    onChange={(e) => setReceiptFooter(e.target.value)}
                    placeholder="Thank you for shopping with us! Please come again."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Actions Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                {hasShopChanges ? (
                  <span className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    You have unsaved changes in your store branding
                  </span>
                ) : (
                  <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Store settings are up to date
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {hasShopChanges && (
                  <button
                    type="button"
                    onClick={handleResetShopSettings}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors"
                  >
                    Discard Changes
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isSavingShop || !hasShopChanges}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all ${
                    hasShopChanges && !isSavingShop
                      ? 'bg-slate-900 hover:bg-slate-800'
                      : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {isSavingShop ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Store Settings...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Shop Branding & Theme</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : (
        /* ========================================================================= */
        /* VIEW B: PERSONAL PROFILE & PASSWORD UPDATE                                */
        /* ========================================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (col-span-2): Forms */}
          <div className="lg:col-span-2 space-y-6">
            {/* Card A: Personal Details Form */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-600" />
                    Personal Information
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update your display name, contact phone number, and login credentials.
                  </p>
                </div>

                {hasProfileChanges && (
                  <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    Unsaved Changes
                  </span>
                )}
              </div>

              <form onSubmit={handleUpdateProfile} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                      required
                    />
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 01700000000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                      required
                    />
                  </div>

                  {/* Email / Username */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      Email / Login Username <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. owner@shopsphere.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                      required
                    />
                    <p className="text-[11px] text-slate-400">Used to sign in across POS terminal and dashboard.</p>
                  </div>

                  {/* Account Role (Read-only) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                      {t.profile.systemRole}
                    </label>
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-sm font-semibold cursor-not-allowed">
                      <span className="capitalize">{user?.role}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-200 px-2 py-0.5 rounded">
                        Fixed
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">Role permissions are centrally controlled.</p>
                  </div>

                  {/* Language Preference */}
                  <div className="space-y-1.5 sm:col-span-2 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t.common.language} (English / বাংলা)</span>
                      </label>
                      <p className="text-[11px] text-slate-400">
                        Select your preferred interface language across dashboard and POS counter.
                      </p>
                    </div>
                    <LanguageToggle />
                  </div>
                </div>

                {/* Form Action Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  {hasProfileChanges && (
                    <button
                      type="button"
                      onClick={handleResetProfile}
                      className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors"
                    >
                      Discard Changes
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={isSavingProfile || !hasProfileChanges}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all ${
                      hasProfileChanges && !isSavingProfile
                        ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                        : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isSavingProfile ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Profile Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Card B: Security & Password Update */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-emerald-600" />
                  Change Password & Security
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ensure your terminal account uses a strong password to protect retail transactions and stock records.
                </p>
              </div>

              <form onSubmit={handleUpdatePassword} className="p-6 space-y-4">
                <div className="space-y-4 max-w-xl">
                  {/* Current Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                      <span>Current Password <span className="text-rose-500">*</span></span>
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      >
                        {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* New Password */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        New Password <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
                          required
                          minLength={6}
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Confirm New Password */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Confirm New Password <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-type new password"
                          className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl border text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 transition-all ${
                            confirmPassword && newPassword !== confirmPassword
                              ? 'border-rose-300 focus:ring-rose-500/20 focus:border-rose-500'
                              : 'border-slate-200 focus:ring-emerald-500/20 focus:border-emerald-600'
                          }`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Password Match Status indicator */}
                  {confirmPassword && (
                    <div className="text-xs flex items-center gap-1.5">
                      {newPassword === confirmPassword ? (
                        <span className="text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Passwords match
                        </span>
                      ) : (
                        <span className="text-rose-600 font-semibold flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> Passwords do not match yet
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={isUpdatingPassword || !currentPassword || !newPassword || newPassword !== confirmPassword}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all ${
                      currentPassword && newPassword && newPassword === confirmPassword && !isUpdatingPassword
                        ? 'bg-slate-900 hover:bg-slate-800'
                        : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isUpdatingPassword ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Updating Password...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Update Password</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column (col-span-1): Role Privileges & Terminal Info */}
          <div className="space-y-6">
            {/* Privileges Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Role Permissions</h3>
                  <p className="text-[11px] text-slate-500">Access granted for {user?.role} level</p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    POS Counter Billing
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    Allowed
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Product Catalog Lookup
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    Allowed
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    {isOwner ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    Wholesale Cost Visibility
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isOwner
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-500 bg-slate-100'
                    }`}
                  >
                    {isOwner ? 'Allowed' : 'Owner Only'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    {isOwner ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    Suppliers & Restock POs
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isOwner
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-500 bg-slate-100'
                    }`}
                  >
                    {isOwner ? 'Allowed' : 'Owner Only'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    {isOwner ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    Profit & Sales Reports
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isOwner
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-500 bg-slate-100'
                    }`}
                  >
                    {isOwner ? 'Allowed' : 'Owner Only'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    {isOwner ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    Staff & Salesmen Hiring
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isOwner
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-500 bg-slate-100'
                    }`}
                  >
                    {isOwner ? 'Allowed' : 'Owner Only'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-slate-700">
                  <span className="flex items-center gap-2">
                    {isOwner ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    Store Branding & Theme Customizer
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isOwner
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-500 bg-slate-100'
                    }`}
                  >
                    {isOwner ? 'Allowed' : 'Owner Only'}
                  </span>
                </div>
              </div>
            </div>

            {/* Terminal Security Best Practices */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Counter Security Tips</span>
              </div>
              <ul className="text-[11px] text-slate-600 space-y-2 list-disc list-inside">
                <li>Always sign out before stepping away from the POS billing counter.</li>
                <li>Keep login passwords confidential and never share terminal sessions.</li>
                <li>Use a distinct password for cashier counters to prevent unauthorized price or void actions.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Globe } from 'lucide-react';

interface LanguageToggleProps {
  variant?: 'pill' | 'segmented' | 'compact';
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  variant = 'segmented',
  className = '',
}) => {
  const { language, setLanguage, toggleLanguage } = useLanguage();

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={toggleLanguage}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-xs ${className}`}
        title={language === 'en' ? 'বাংলা ভাষায় পরিবর্তন করুন' : 'Switch to English'}
      >
        <Globe className="w-3.5 h-3.5 text-emerald-600" />
        <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200 shadow-xs ${className}`}
      title="Language Switcher / ভাষা পরিবর্তন"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
          language === 'en'
            ? 'bg-white text-slate-900 shadow-xs scale-102'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <span>EN</span>
      </button>
      <button
        type="button"
        onClick={() => setLanguage('bn')}
        className={`px-3 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
          language === 'bn'
            ? 'bg-emerald-600 text-white shadow-xs scale-102'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <span>বাংলা</span>
      </button>
    </div>
  );
};


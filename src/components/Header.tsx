import React from 'react';
import { Car, Sparkles, History } from 'lucide-react';
import { Currency } from '../types';
import { CURRENCY_RATES } from '../utils/formatters';

interface HeaderProps {
  currentCurrency: Currency;
  onCurrencyChange: (c: Currency) => void;
  savedCount: number;
  onOpenHistory: () => void;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentCurrency,
  onCurrencyChange,
  savedCount,
  onOpenHistory,
  onReset,
}) => {
  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        {/* Brand */}
        <button
          onClick={onReset}
          className="flex items-center gap-3 text-left group transition-transform active:scale-98"
          title="მთავარ გვერდზე დაბრუნება"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-xs group-hover:bg-slate-800 transition-colors">
            <Car className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-slate-900 tracking-tight">AutoDamage AI</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                <Sparkles className="w-3 h-3 text-indigo-600" />
                Gemini Vision
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              დაზიანებული ავტომობილის ექსპერტიზა და ხარჯთაღრიცხვა
            </p>
          </div>
        </button>

        {/* Actions & Currency Switcher */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Currency toggle */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(['GEL', 'USD', 'EUR'] as Currency[]).map((curr) => {
              const info = CURRENCY_RATES[curr];
              const isSelected = currentCurrency === curr;
              return (
                <button
                  key={curr}
                  onClick={() => onCurrencyChange(curr)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80 font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title={info.labelKa}
                >
                  {info.symbol} {curr}
                </button>
              );
            })}
          </div>

          {/* History Button */}
          <button
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-colors"
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">ისტორია</span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.2 bg-slate-900 text-white rounded-full text-[10px] font-bold">
                {savedCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { ReportView } from './components/ReportView';
import { HistoryModal } from './components/HistoryModal';
import { AnalysisReport, Currency } from './types';
import { CURRENCY_RATES } from './utils/formatters';
import { SampleCar } from './data/sampleCars';

const LOCAL_STORAGE_HISTORY_KEY = 'autodamage_history_v2';

export default function App() {
  const [activeReport, setActiveReport] = useState<AnalysisReport | null>(null);
  const [currency, setCurrency] = useState<Currency>('USD');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalysisReport[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_HISTORY_KEY);
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load history from localStorage', e);
    }
  }, []);

  // Save history to localStorage
  const persistHistory = (updatedHistory: AnalysisReport[]) => {
    setHistory(updatedHistory);
    try {
      localStorage.setItem(LOCAL_STORAGE_HISTORY_KEY, JSON.stringify(updatedHistory));
    } catch (e) {
      console.error('Failed to save history to localStorage', e);
    }
  };

  const handleUpdateReport = (updatedReport: AnalysisReport) => {
    setActiveReport(updatedReport);
    persistHistory(history.map((h) => (h.id === updatedReport.id ? updatedReport : h)));
  };

  const handleCurrencyChange = (nextCurrency: Currency) => {
    if (nextCurrency === currency) return;

    if (!activeReport) {
      setCurrency(nextCurrency);
      return;
    }

    const fromRate = CURRENCY_RATES[currency].rateFromGel;
    const toRate = CURRENCY_RATES[nextCurrency].rateFromGel;
    const factor = toRate / fromRate;
    const convert = (value: number | undefined) => Math.round((Number(value) || 0) * factor);

    const converted: AnalysisReport = {
      ...activeReport,
      currency: nextCurrency,
      damageItems: activeReport.damageItems.map((item) => ({
        ...item,
        costOriginal: convert(item.costOriginal),
        costPatent: convert(item.costPatent),
        straightenCost: convert(item.straightenCost),
        paintCost: convert(item.paintCost),
        installCost: convert(item.installCost),
        costNewOem: item.costNewOem === undefined ? undefined : convert(item.costNewOem),
        costUsedOem: item.costUsedOem === undefined ? undefined : convert(item.costUsedOem),
        costAftermarket: item.costAftermarket === undefined ? undefined : convert(item.costAftermarket),
        laborCost: item.laborCost === undefined ? undefined : convert(item.laborCost),
      })),
      laborBreakdown: {
        ...activeReport.laborBreakdown,
        bodywork: convert(activeReport.laborBreakdown.bodywork),
        painting: convert(activeReport.laborBreakdown.painting),
        disassemblyAssembly: convert(activeReport.laborBreakdown.disassemblyAssembly),
        mechanicalAlignment: convert(activeReport.laborBreakdown.mechanicalAlignment),
        totalLabor: convert(activeReport.laborBreakdown.totalLabor),
      },
    };

    setCurrency(nextCurrency);
    setActiveReport(converted);
    persistHistory(history.map((h) => (h.id === converted.id ? converted : h)));
  };

  const handleAnalyze = async (payload: {
    images?: Array<{
      base64: string;
      mimeType: string;
      slot: string;
      slotLabel: string;
    }>;
    imageBase64?: string;
    mimeType?: string;
    additionalNotes?: string;
    carHint?: { make?: string; model?: string; year?: string };
  }) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze-damage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...payload,
          currency,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `სერვერის შეცდომა (${response.status})`);
      }

      const report: AnalysisReport = await response.json();
      setActiveReport(report);

      // Automatically add to history
      const updated = [report, ...history.filter((h) => h.id !== report.id)].slice(0, 20);
      persistHistory(updated);
    } catch (err: any) {
      console.error('Analysis error:', err);
      setError(
        err.message ||
          'სურათის ანალიზისას მოხდა შეცდომა. დარწმუნდით, რომ ფოტოები მკაფიოა და სცადეთ თავიდან.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSample = (sample: SampleCar) => {
    setCurrency(sample.report.currency);
    setActiveReport(sample.report);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveToHistory = () => {
    if (!activeReport) return;
    if (!history.some((h) => h.id === activeReport.id)) {
      persistHistory([activeReport, ...history]);
    }
  };

  const handleDeleteHistoryItem = (id: string) => {
    persistHistory(history.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    persistHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <Header
        currentCurrency={currency}
        onCurrencyChange={handleCurrencyChange}
        savedCount={history.length}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onReset={() => {
          setActiveReport(null);
          setError(null);
        }}
      />

      {/* Main Content Body */}
      <main className="flex-1">
        {activeReport ? (
          <ReportView
            report={activeReport}
            onUpdateReport={setActiveReport}
            currency={currency}
            onNewAnalysis={() => {
              setActiveReport(null);
              setError(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveToHistory={handleSaveToHistory}
            isSaved={history.some((h) => h.id === activeReport.id)}
          />
        ) : (
          <UploadSection
            onAnalyze={handleAnalyze}
            onSelectSample={handleSelectSample}
            isLoading={isLoading}
            currency={currency}
            error={error}
            onClearError={() => setError(null)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} AutoDamage AI • ავტომობილის დაზიანების AI ექსპერტიზა და ხარჯთაღრიცხვა
          </p>
          <div className="flex items-center gap-3 text-slate-500 font-medium">
            <span>ორიგინალი (OEM)</span>
            <span>•</span>
            <span>პატენტი (ტაივანი)</span>
            <span>•</span>
            <span>გასწორება (თუნუქი)</span>
            <span>•</span>
            <span>შეღებვა</span>
          </div>
        </div>
      </footer>

      {/* History Modal */}
      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onSelectReport={(rep) => {
          setCurrency(rep.currency);
          setActiveReport(rep);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onDeleteReport={handleDeleteHistoryItem}
        onClearAll={handleClearHistory}
        currency={currency}
      />
    </div>
  );
}

import React, { useState } from 'react';
import {
  Car,
  Clock,
  Wrench,
  Sparkles,
  Printer,
  RotateCcw,
  ShieldAlert,
  Layers,
  Check,
  Share2,
  Bookmark,
  DollarSign,
  Maximize2,
  X,
  Plus,
  Trash2,
  Edit3,
  ShoppingBag,
  FileText,
  SlidersHorizontal,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { AnalysisReport, Currency, DamageItem } from '../types';
import {
  formatPrice,
  calculateDetailedTotals,
  getSeverityBadge,
} from '../utils/formatters';
import { AddPartModal } from './AddPartModal';
import { OfficialActModal } from './OfficialActModal';
import { MarketplaceDeals } from './MarketplaceDeals';

interface ReportViewProps {
  report: AnalysisReport;
  onUpdateReport: (updated: AnalysisReport) => void;
  currency: Currency;
  onNewAnalysis: () => void;
  onSaveToHistory?: () => void;
  isSaved?: boolean;
}

export const ReportView: React.FC<ReportViewProps> = ({
  report,
  onUpdateReport,
  currency,
  onNewAnalysis,
  onSaveToHistory,
  isSaved = false,
}) => {
  const [activeTab, setActiveTab] = useState<'appraisal' | 'marketplace'>('appraisal');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number>(0);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState<boolean>(false);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);

  // Modals
  const [isAddPartOpen, setIsAddPartOpen] = useState<boolean>(false);
  const [isOfficialActOpen, setIsOfficialActOpen] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const photos = report.photos && report.photos.length > 0 
    ? report.photos 
    : (report.imageUrl ? [{ id: 'p0', slot: 'front' as const, slotLabelKa: 'მთავარი ფოტო', dataUrl: report.imageUrl, mimeType: 'image/jpeg' }] : []);

  const currentPhoto = photos[selectedPhotoIndex] || photos[0];
  const detailed = calculateDetailedTotals(report);
  const severityInfo = getSeverityBadge(report.overallSeverity);

  // Toggle single item option between 'original' and 'patent'
  const handleToggleItemOption = (itemId: string, option: 'original' | 'patent') => {
    const updatedItems = report.damageItems.map((item) =>
      item.id === itemId ? { ...item, selectedOption: option } : item
    );
    onUpdateReport({ ...report, damageItems: updatedItems });
  };

  // Bulk set all items to original or patent
  const handleBulkSetOption = (option: 'original' | 'patent') => {
    const updatedItems = report.damageItems.map((item) => ({
      ...item,
      selectedOption: option,
    }));
    onUpdateReport({ ...report, damageItems: updatedItems });
  };

  // Add new damage item
  const handleAddDamageItem = (newItem: DamageItem) => {
    const updatedItems = [...report.damageItems, newItem];
    const calc = calculateDetailedTotals({ ...report, damageItems: updatedItems });
    onUpdateReport({
      ...report,
      damageItems: updatedItems,
      laborBreakdown: {
        ...report.laborBreakdown,
        bodywork: calc.sumStraighten,
        painting: calc.sumPaint,
        disassemblyAssembly: calc.sumInstall,
        totalLabor: calc.totalLabor,
      },
    });
  };

  // Delete damage item
  const handleDeleteDamageItem = (itemId: string) => {
    const updatedItems = report.damageItems.filter((it) => it.id !== itemId);
    const calc = calculateDetailedTotals({ ...report, damageItems: updatedItems });
    onUpdateReport({
      ...report,
      damageItems: updatedItems,
      laborBreakdown: {
        ...report.laborBreakdown,
        bodywork: calc.sumStraighten,
        painting: calc.sumPaint,
        disassemblyAssembly: calc.sumInstall,
        totalLabor: calc.totalLabor,
      },
    });
  };

  // Update specific price on damage item
  const handleUpdateItemPrice = (
    itemId: string,
    field: 'costOriginal' | 'costPatent' | 'straightenCost' | 'paintCost' | 'installCost',
    value: number
  ) => {
    const updatedItems = report.damageItems.map((it) => {
      if (it.id !== itemId) return it;
      const updated = { ...it, [field]: Math.max(0, value) };
      updated.laborCost = (updated.straightenCost || 0) + (updated.paintCost || 0) + (updated.installCost || 0);
      return updated;
    });

    const calc = calculateDetailedTotals({ ...report, damageItems: updatedItems });
    onUpdateReport({
      ...report,
      damageItems: updatedItems,
      laborBreakdown: {
        ...report.laborBreakdown,
        bodywork: calc.sumStraighten,
        painting: calc.sumPaint,
        disassemblyAssembly: calc.sumInstall,
        totalLabor: calc.totalLabor,
      },
    });
  };

  const handleCopySummary = () => {
    const lines = report.damageItems.map(
      (it) =>
        `• ${it.partNameKa}: ორიგინალი: ${formatPrice(it.costOriginal, currency)} | პატენტი: ${formatPrice(it.costPatent, currency)} | გასწორება: ${formatPrice(it.straightenCost, currency)} | შეღებვა: ${formatPrice(it.paintCost, currency)} | მონტაჟი: ${formatPrice(it.installCost, currency)}`
    );

    const text = `
ავტოდაზიანების AI ხარჯთაღრიცხვა
ავტომობილი: ${report.vehicle.make} ${report.vehicle.model} (${report.vehicle.yearRange})
VIN: ${report.vehicle.vin || 'არ არის მითითებული'}
დაზიანების ხარისხი: ${severityInfo.labelKa}

დაზიანებული დეტალები (${report.damageItems.length} ერთეული):
${lines.join('\n')}

საბოლოო შეჯამება:
1) ყველა ორიგინალით + ხელობა: ${formatPrice(detailed.totalOriginal, currency)}
2) ყველა პატენტი/ტაივანით + ხელობა: ${formatPrice(detailed.totalPatent, currency)}
3) შერჩეული კომბინაცია: ${formatPrice(detailed.customTotal, currency)}

ხელობის განაწილება:
- გასწორება (თუნუქი): ${formatPrice(detailed.sumStraighten, currency)}
- შეღებვა: ${formatPrice(detailed.sumPaint, currency)}
- დაშლა/აწყობა: ${formatPrice(detailed.sumInstall, currency)}
- სულ ხელობა: ${formatPrice(detailed.totalLabor, currency)}

სავარაუდო ვადა: ${report.estimatedDaysToRepair}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Top Main Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
        {/* Left Side: Back & Tab Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onNewAnalysis}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">ახალი შეფასება</span>
          </button>

          {/* Tab buttons */}
          <div className="flex items-center bg-slate-200/80 p-1 rounded-xl border border-slate-300">
            <button
              onClick={() => setActiveTab('appraisal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'appraisal'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              <span>ხარჯთაღრიცხვა ({report.damageItems.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('marketplace')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'marketplace'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>ნაწილების შეთავაზებები</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-amber-400 text-slate-950 rounded-full font-black">
                Hot
              </span>
            </button>
          </div>
        </div>

        {/* Right Side Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Add part button */}
          <button
            onClick={() => setIsAddPartOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors cursor-pointer shadow-2xs"
            title="დაამატეთ ლანჟერონი, რადიატორი, აირბაგი ან ნებისმიერი დეტალი"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-600" />
            <span>დეტალის დამატება</span>
          </button>

          {/* Official Act Button */}
          <button
            onClick={() => setIsOfficialActOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-colors cursor-pointer shadow-2xs"
            title="ოფიციალური ექსპერტიზის აქტის ფორმატის ნახვა და ბეჭდვა"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
            <span>ოფიციალური აქტი</span>
          </button>

          {onSaveToHistory && (
            <button
              onClick={onSaveToHistory}
              disabled={isSaved}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 cursor-default'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 shadow-2xs'
              }`}
            >
              {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'შენახულია' : 'შენახვა'}</span>
            </button>
          )}

          <button
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition-colors cursor-pointer shadow-2xs"
            title="ტექსტის კოპირება"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{copiedNotification ? 'დაკოპირდა!' : 'გაზიარება'}</span>
          </button>
        </div>
      </div>

      {/* Main Content conditionally rendered based on tab */}
      {activeTab === 'marketplace' ? (
        <MarketplaceDeals report={report} currency={currency} />
      ) : (
        <>
          {/* Vehicle Summary Header Banner */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span className="text-xs font-bold px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full flex items-center gap-1">
                    <Car className="w-3 h-3 text-indigo-600" />
                    {report.vehicle.yearRange}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full border ${severityInfo.bgClass} ${severityInfo.textClass} ${severityInfo.borderClass}`}
                  >
                    {severityInfo.labelKa}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                      report.isDrivable
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {report.isDrivable ? '✓ გადაადგილებადია' : '✗ საჭიროებს ევაკუატორს'}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {report.vehicle.make} {report.vehicle.model}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  ფერი: <span className="font-semibold text-slate-700">{report.vehicle.bodyColor}</span> • ძარა:{' '}
                  <span className="font-semibold text-slate-700">{report.vehicle.bodyType}</span> • აღმოჩენილია{' '}
                  <span className="font-bold text-indigo-600">{report.damageItems.length} დაზიანებული დეტალი</span>
                  {report.vehicle.vin && (
                    <> • VIN: <span className="font-mono font-bold text-slate-800">{report.vehicle.vin}</span></>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 shrink-0">
                <div className="p-2.5 bg-indigo-600 text-white rounded-xl">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    სავარაუდო ხანგრძლივობა
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-slate-900">
                    {report.estimatedDaysToRepair}
                  </p>
                </div>
              </div>
            </div>

            {/* Damage Summary Text */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900">ექსპერტის დასკვნა: </span>
                {report.damageSummary}
              </p>
            </div>
          </div>

          {/* Grid: Left Column (Multi-Angle Gallery) + Right Column (Pricing Comparison) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
            {/* Multi-Angle Photo Gallery (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-xs flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    გადაღებული რაკურსები ({photos.length})
                  </span>
                  <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                    {currentPhoto?.slotLabelKa || 'რაკურსი'}
                  </span>
                </div>

                {/* Main Active Photo View */}
                <div className="relative aspect-4/3 rounded-2xl overflow-hidden bg-slate-950 group mb-3 shadow-inner">
                  {currentPhoto && (
                    <img
                      src={currentPhoto.dataUrl}
                      alt={currentPhoto.slotLabelKa}
                      className="w-full h-full object-contain"
                    />
                  )}
                  <button
                    onClick={() => setIsPhotoModalOpen(true)}
                    className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 text-white rounded-xl backdrop-blur-xs transition-colors cursor-pointer"
                    title="გადიდება"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-xs text-white text-xs font-bold px-3 py-1 rounded-lg">
                    {currentPhoto?.slotLabelKa}
                  </div>
                </div>

                {/* Thumbnail Navigation Strip */}
                {photos.length > 1 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mt-auto">
                    {photos.map((ph, idx) => (
                      <button
                        key={ph.id || idx}
                        type="button"
                        onClick={() => setSelectedPhotoIndex(idx)}
                        className={`relative rounded-xl overflow-hidden aspect-video border-2 transition-all cursor-pointer ${
                          selectedPhotoIndex === idx
                            ? 'border-indigo-600 ring-2 ring-indigo-500/20 shadow-xs'
                            : 'border-slate-200 opacity-70 hover:opacity-100 hover:border-slate-300'
                        }`}
                      >
                        <img src={ph.dataUrl} alt={ph.slotLabelKa} className="w-full h-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 bg-black/60 text-[9px] text-white text-center font-bold py-0.5 truncate px-1">
                          {ph.slotLabelKa.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cost Comparison Cards (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-indigo-600" />
                    ხარჯთაღრიცხვის შედარებითი ანალიზი
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleBulkSetOption('original')}
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      ყველა ორიგინალით
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkSetOption('patent')}
                      className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      ყველა პატენტით
                    </button>
                  </div>
                </div>

                {/* 3 Main Pricing Columns */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-5">
                  {/* Option A: All Original */}
                  <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 relative">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-full">
                      100% ორიგინალი
                    </span>
                    <p className="text-xs text-slate-600 mt-2 font-medium">ქარხნული OEM დეტალები</p>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                      {formatPrice(detailed.totalOriginal, currency)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-2 space-y-0.5 pt-2 border-t border-indigo-200/60">
                      <div className="flex justify-between">
                        <span>ნაწილები:</span>
                        <span className="font-semibold">{formatPrice(detailed.sumOriginalParts, currency)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>ხელობა:</span>
                        <span className="font-semibold">{formatPrice(detailed.totalLabor, currency)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Option B: All Patent / Taiwan */}
                  <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/40 relative">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                      პატენტი / ტაივანი
                    </span>
                    <p className="text-xs text-slate-600 mt-2 font-medium">ბიუჯეტური ანალოგი</p>
                    <div className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                      {formatPrice(detailed.totalPatent, currency)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-2 space-y-0.5 pt-2 border-t border-amber-200/60">
                      <div className="flex justify-between">
                        <span>ნაწილები:</span>
                        <span className="font-semibold">{formatPrice(detailed.sumPatentParts, currency)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>ხელობა:</span>
                        <span className="font-semibold">{formatPrice(detailed.totalLabor, currency)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Option C: Custom Choice */}
                  <div className="p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/40 relative shadow-sm">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-600 text-white rounded-full">
                      შერჩეული კომბინაცია
                    </span>
                    <p className="text-xs text-slate-600 mt-2 font-medium">თქვენ მიერ მონიშნული</p>
                    <div className="text-xl sm:text-2xl font-black text-emerald-800 mt-1">
                      {formatPrice(detailed.customTotal, currency)}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-2 space-y-0.5 pt-2 border-t border-emerald-300">
                      <div className="flex justify-between">
                        <span>ნაწილები:</span>
                        <span className="font-semibold">{formatPrice(detailed.sumSelectedParts, currency)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>ხელობა:</span>
                        <span className="font-semibold">{formatPrice(detailed.totalLabor, currency)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Labor Breakdown Mini Strip */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
                    <span className="flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-indigo-600" />
                      ხელობის განაწილება
                    </span>
                    <span className="text-slate-900 font-extrabold">
                      სულ: {formatPrice(detailed.totalLabor, currency)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">გასწორება (თუნუქი)</span>
                      <span className="font-bold text-slate-900">
                        {formatPrice(detailed.sumStraighten, currency)}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">შეღებვა / ლაქი</span>
                      <span className="font-bold text-slate-900">
                        {formatPrice(detailed.sumPaint, currency)}
                      </span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 block">დაშლა-აწყობა</span>
                      <span className="font-bold text-slate-900">
                        {formatPrice(detailed.sumInstall, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Section: Itemized Damage Details (ცალ-ცალკე დეტალების შეფასება & რედაქტირება) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                    დაზიანებული დეტალების შეფასება ცალ-ცალკე
                  </h2>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                    {report.damageItems.length} ერთეული
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  თითოეული ნაწილის ორიგინალი და პატენტის ფასი, გასწორების და შეღებვის ხარჯი (შესაძლებელია ჩასწორება)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Toggle inline edit mode */}
                <button
                  type="button"
                  onClick={() => setIsEditMode(!isEditMode)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isEditMode
                      ? 'bg-amber-100 border-amber-300 text-amber-900 font-extrabold'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditMode ? 'რედაქტირების დასრულება' : 'ფასების ჩასწორება'}</span>
                </button>

                {/* Add new part */}
                <button
                  type="button"
                  onClick={() => setIsAddPartOpen(true)}
                  className="px-3 py-1.5 rounded-xl border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>დეტალის დამატება</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkSetOption('original')}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  ყველა ორიგინალი
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkSetOption('patent')}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  ყველა პატენტი
                </button>
              </div>
            </div>

            {/* Damage Items List / Detailed Cards */}
            <div className="space-y-4">
              {report.damageItems.map((item, idx) => {
                const isOriginalSelected = item.selectedOption !== 'patent';
                const selectedPartCost = isOriginalSelected ? item.costOriginal : item.costPatent;
                const itemLaborCost = item.straightenCost + item.paintCost + item.installCost;
                const itemTotalCost = selectedPartCost + itemLaborCost;
                const isThisItemEditing = isEditMode || editingItemId === item.id;

                return (
                  <div
                    key={item.id || idx}
                    className="p-4 sm:p-5 rounded-2xl border border-slate-200 hover:border-indigo-300 transition-all bg-white shadow-2xs relative group"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Part Title & Description */}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <h3 className="text-base font-extrabold text-slate-900">
                            {item.partNameKa}
                          </h3>
                          <span className="text-xs text-slate-400 font-medium">({item.partName})</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              item.action === 'replace'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {item.actionKa || (item.action === 'replace' ? 'შეცვლა' : 'გასწორება/შეღებვა')}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 mb-2 leading-relaxed">
                          {item.damageDescription}
                        </p>

                        <div className="flex flex-wrap items-center gap-2">
                          {item.notes && (
                            <p className="text-[11px] text-amber-700 bg-amber-50/70 border border-amber-200/60 px-2.5 py-0.5 rounded-lg inline-block">
                              💡 <strong>რჩევა:</strong> {item.notes}
                            </p>
                          )}

                          {/* Quick link to marketplace for this part */}
                          <button
                            type="button"
                            onClick={() => setActiveTab('marketplace')}
                            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-0.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>შეთავაზებები (თეგეტა, ამბოლი, ელიავა)</span>
                          </button>
                        </div>
                      </div>

                      {/* Individual Price Blocks (ორიგინალი vs პატენტი / გასწორება / შეღებვა / მონტაჟი) */}
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        {/* Part Selector (Original vs Patent) */}
                        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleToggleItemOption(item.id, 'original')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isOriginalSelected
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <span className="block text-[9px] uppercase tracking-wider font-medium opacity-80">
                              ორიგინალი
                            </span>
                            <span>{formatPrice(item.costOriginal, currency)}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleItemOption(item.id, 'patent')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              !isOriginalSelected
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <span className="block text-[9px] uppercase tracking-wider font-medium opacity-80">
                              პატენტი / ტაივანი
                            </span>
                            <span>{formatPrice(item.costPatent, currency)}</span>
                          </button>
                        </div>

                        {/* Labor Breakdown tags */}
                        <div className="hidden sm:flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 text-[11px]">
                          <div className="px-2 py-1 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px]">გასწორება</span>
                            <span className="font-bold text-slate-800">
                              {item.straightenCost > 0 ? formatPrice(item.straightenCost, currency) : '—'}
                            </span>
                          </div>
                          <div className="px-2 py-1 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px]">შეღებვა</span>
                            <span className="font-bold text-slate-800">
                              {item.paintCost > 0 ? formatPrice(item.paintCost, currency) : '—'}
                            </span>
                          </div>
                          <div className="px-2 py-1 bg-white rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px]">მონტაჟი</span>
                            <span className="font-bold text-slate-800">
                              {item.installCost > 0 ? formatPrice(item.installCost, currency) : '—'}
                            </span>
                          </div>
                        </div>

                        {/* Item Total */}
                        <div className="min-w-[110px] text-right bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-500 font-medium block">
                            ჯამი ({isOriginalSelected ? 'ორიგინალი' : 'პატენტი'} + ხელობა)
                          </span>
                          <span className="text-base font-extrabold text-slate-900">
                            {formatPrice(itemTotalCost, currency)}
                          </span>
                        </div>

                        {/* Row Action Buttons (Edit & Delete) */}
                        <div className="flex items-center gap-1 pl-1">
                          <button
                            type="button"
                            onClick={() => setEditingItemId(editingItemId === item.id ? null : item.id)}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              isThisItemEditing
                                ? 'bg-amber-100 border-amber-300 text-amber-900'
                                : 'text-slate-400 hover:text-slate-700 border-transparent hover:border-slate-200'
                            }`}
                            title="ფასების რედაქტირება"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteDamageItem(item.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                            title="დეტალის წაშლა"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Inline Editing Controls (when active) */}
                    {isThisItemEditing && (
                      <div className="mt-4 pt-3 border-t border-slate-200 bg-amber-50/40 p-3 rounded-xl">
                        <span className="text-xs font-bold text-amber-900 block mb-2">
                          ფასების ჩასწორება ({currency}) - ცვლილებები მომენტალურად აისახება:
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">ორიგინალი</label>
                            <input
                              type="number"
                              min="0"
                              value={item.costOriginal}
                              onChange={(e) => handleUpdateItemPrice(item.id, 'costOriginal', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white font-bold text-indigo-700"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">პატენტი</label>
                            <input
                              type="number"
                              min="0"
                              value={item.costPatent}
                              onChange={(e) => handleUpdateItemPrice(item.id, 'costPatent', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white font-bold text-amber-700"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">გასწორება (თუნუქი)</label>
                            <input
                              type="number"
                              min="0"
                              value={item.straightenCost}
                              onChange={(e) => handleUpdateItemPrice(item.id, 'straightenCost', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white font-medium"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">შეღებვა</label>
                            <input
                              type="number"
                              min="0"
                              value={item.paintCost}
                              onChange={(e) => handleUpdateItemPrice(item.id, 'paintCost', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white font-medium"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-600 block mb-0.5">მონტაჟი</label>
                            <input
                              type="number"
                              min="0"
                              value={item.installCost}
                              onChange={(e) => handleUpdateItemPrice(item.id, 'installCost', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-300 rounded-md bg-white font-medium"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Add Part Bar */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                სულ აღრიცხულია: <strong>{report.damageItems.length} დეტალი</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsAddPartOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>ახალი დეტალის დამატება (ლანჟერონი, რადიატორი...)</span>
              </button>
            </div>
          </div>

          {/* Safety Warnings & Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Safety Warnings */}
            <div className="bg-rose-50/50 rounded-3xl border border-rose-200 p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-3 text-rose-900">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm sm:text-base font-bold">უსაფრთხოების გაფრთხილებები</h3>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-rose-800">
                {report.safetyWarnings.map((warning, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-rose-500 font-bold">•</span>
                    <span>{warning}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommendations */}
            <div className="bg-indigo-50/50 rounded-3xl border border-indigo-200 p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-3 text-indigo-950">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm sm:text-base font-bold">ექსპერტის რეკომენდაციები</h3>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-indigo-900">
                {report.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-indigo-500 font-bold">✓</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      {/* Zoomed Photo Modal */}
      {isPhotoModalOpen && currentPhoto && (
        <div
          onClick={() => setIsPhotoModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center"
          >
            <button
              onClick={() => setIsPhotoModalOpen(false)}
              className="absolute -top-12 right-0 p-2 text-white/80 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={currentPhoto.dataUrl}
              alt="Zoomed"
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
            />
            <p className="text-white text-xs font-semibold mt-3">
              {currentPhoto.slotLabelKa} ({selectedPhotoIndex + 1} / {photos.length})
            </p>
          </div>
        </div>
      )}

      {/* Add Part Modal */}
      <AddPartModal
        isOpen={isAddPartOpen}
        onClose={() => setIsAddPartOpen(false)}
        onAddPart={handleAddDamageItem}
        currency={currency}
      />

      {/* Official Appraisal Act Modal */}
      <OfficialActModal
        isOpen={isOfficialActOpen}
        onClose={() => setIsOfficialActOpen(false)}
        report={report}
        onUpdateReport={onUpdateReport}
        currency={currency}
      />
    </div>
  );
};

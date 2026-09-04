import React from 'react';
import { X, Trash2, Calendar, Car, ArrowRight, Bookmark, Layers } from 'lucide-react';
import { AnalysisReport, Currency } from '../types';
import { getSeverityBadge } from '../utils/formatters';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: AnalysisReport[];
  onSelectReport: (report: AnalysisReport) => void;
  onDeleteReport: (id: string) => void;
  onClearAll: () => void;
  currency: Currency;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  history,
  onSelectReport,
  onDeleteReport,
  onClearAll,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              შენახული ექსპერტიზების ისტორია ({history.length})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                onClick={onClearAll}
                className="text-xs text-rose-600 hover:text-rose-700 font-medium px-2 py-1 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
              >
                ყველას წაშლა
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 divide-y divide-slate-100">
          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Car className="w-12 h-12 mx-auto mb-3 opacity-40 text-slate-400" />
              <p className="text-sm font-semibold text-slate-600">ისტორია ცარიელია</p>
              <p className="text-xs mt-1 text-slate-400">
                შეაფასეთ ავტომობილი და დააჭირეთ „შენახვას“ აქ დასამატებლად.
              </p>
            </div>
          ) : (
            history.map((rep) => {
              const severity = getSeverityBadge(rep.overallSeverity);
              const dateStr = new Date(rep.timestamp).toLocaleDateString('ka-GE', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              const thumbUrl = rep.photos?.[0]?.dataUrl || rep.imageUrl || '';

              return (
                <div
                  key={rep.id}
                  className="py-3.5 flex items-center justify-between gap-3 group hover:bg-slate-50/80 px-2 rounded-xl transition-colors"
                >
                  <div
                    onClick={() => {
                      onSelectReport(rep);
                      onClose();
                    }}
                    className="flex items-center gap-3.5 flex-1 cursor-pointer"
                  >
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt="Thumbnail"
                        className="w-16 h-12 rounded-lg object-cover bg-slate-900 border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                        <Car className="w-6 h-6 text-slate-400" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {rep.vehicle.make} {rep.vehicle.model}
                        </h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.2 rounded-full border ${severity.bgClass} ${severity.textClass} ${severity.borderClass}`}
                        >
                          {severity.labelKa}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {dateStr}
                        </span>
                        <span>•</span>
                        <span>{rep.damageItems.length} დეტალი</span>
                        {rep.photos && rep.photos.length > 0 && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-indigo-600 font-semibold">
                              <Layers className="w-3 h-3" />
                              {rep.photos.length} რაკურსი
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        onSelectReport(rep);
                        onClose();
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                      title="გახსნა"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteReport(rep.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="წაშლა"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

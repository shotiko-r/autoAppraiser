import React, { useEffect, useState } from 'react';
import { X, Printer, Shield, FileText, Edit3 } from 'lucide-react';
import { AnalysisReport, Currency } from '../types';
import { formatPrice, calculateDetailedTotals, getSeverityBadge } from '../utils/formatters';

interface OfficialActModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: AnalysisReport;
  onUpdateReport: (updated: AnalysisReport) => void;
  currency: Currency;
}

export const OfficialActModal: React.FC<OfficialActModalProps> = ({
  isOpen,
  onClose,
  report,
  onUpdateReport,
  currency,
}) => {
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [vin, setVin] = useState(report.vehicle.vin || '');
  const [licensePlate, setLicensePlate] = useState(report.vehicle.licensePlate || '');
  const [clientName, setClientName] = useState(report.vehicle.clientName || '');
  const [appraiserName, setAppraiserName] = useState(report.vehicle.appraiserName || '');
  const [actNumber, setActNumber] = useState(report.vehicle.actNumber || `DRAFT-${new Date(report.timestamp).getFullYear()}-${String(report.timestamp).slice(-5)}`);
  const [mileage, setMileage] = useState(report.vehicle.mileage || '');

  useEffect(() => {
    setIsEditingMeta(false);
    setVin(report.vehicle.vin || '');
    setLicensePlate(report.vehicle.licensePlate || '');
    setClientName(report.vehicle.clientName || '');
    setAppraiserName(report.vehicle.appraiserName || '');
    setActNumber(report.vehicle.actNumber || `DRAFT-${new Date(report.timestamp).getFullYear()}-${String(report.timestamp).slice(-5)}`);
    setMileage(report.vehicle.mileage || '');
  }, [report.id]);

  if (!isOpen) return null;

  const detailed = calculateDetailedTotals(report);
  const severityInfo = getSeverityBadge(report.overallSeverity);
  const dateStr = new Date(report.timestamp).toLocaleDateString('ka-GE', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handleSaveMeta = () => {
    onUpdateReport({
      ...report,
      vehicle: {
        ...report.vehicle,
        vin,
        licensePlate,
        clientName,
        appraiserName,
        actNumber,
        mileage,
      },
    });
    setIsEditingMeta(false);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2 sm:p-4 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full my-4 flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:rounded-none overflow-hidden"
      >
        {/* Top Control Bar (Hidden on Print) */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 print:hidden shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              ექსპერტიზის აქტის სამუშაო ვერსია (PDF / ბეჭდვის რეჟიმი)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditingMeta(!isEditingMeta)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-white cursor-pointer flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingMeta ? 'რედაქტირების დასრულება' : 'მონაცემების ჩასწორება'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>დაბეჭდვა / PDF შენახვა</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Formal Document Body */}
        <div className="p-6 sm:p-10 overflow-y-auto flex-1 font-serif print:p-0 print:overflow-visible">
          {/* Document Header */}
          <div className="border-b-2 border-slate-900 pb-5 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <span className="text-[10px] font-mono tracking-widest text-slate-500 uppercase font-sans font-bold">
                  AUTODAMAGE AI • DRAFT APPRAISAL REPORT
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-slate-950 font-sans tracking-tight">
                  ავტომობილის დაზიანებისა და აღდგენითი სამუშაოების ექსპერტიზის აქტი
                </h1>
              </div>
              <div className="text-left sm:text-right font-sans">
                <span className="text-xs font-bold text-slate-500 block">აქტის №</span>
                <span className="text-base font-black text-indigo-900">{actNumber}</span>
                <span className="text-xs text-slate-500 block mt-0.5">{dateStr}</span>
              </div>
            </div>

            {/* Editable Meta Form (if enabled) */}
            {isEditingMeta && (
              <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-200 mb-4 font-sans print:hidden">
                <span className="text-xs font-bold text-indigo-950 block mb-2">
                  აქტის რეკვიზიტების რედაქტირება:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">VIN კოდი</label>
                    <input
                      type="text"
                      value={vin}
                      onChange={(e) => setVin(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">სახელმწიფო ნომერი</label>
                    <input
                      type="text"
                      value={licensePlate}
                      onChange={(e) => setLicensePlate(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">გარბენი</label>
                    <input
                      type="text"
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">შემკვეთი / მესაკუთრე</label>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">ექსპერტ-შემფასებელი</label>
                    <input
                      type="text"
                      value={appraiserName}
                      onChange={(e) => setAppraiserName(e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleSaveMeta}
                      className="w-full py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                    >
                      შენახვა
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Vehicle Meta Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl font-sans text-xs border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">მარკა / მოდელი</span>
                <span className="font-extrabold text-slate-900">
                  {report.vehicle.make} {report.vehicle.model}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">წელი / ძარა</span>
                <span className="font-extrabold text-slate-900">
                  {report.vehicle.yearRange} ({report.vehicle.bodyType})
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">VIN კოდი</span>
                <span className="font-mono font-bold text-slate-900">{vin}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">სახ. ნომერი</span>
                <span className="font-extrabold text-indigo-700">{licensePlate}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">ფერი</span>
                <span className="font-semibold text-slate-800">{report.vehicle.bodyColor}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">გარბენი</span>
                <span className="font-semibold text-slate-800">{mileage}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">შემკვეთი</span>
                <span className="font-semibold text-slate-800">{clientName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">დაზიანების ხარისხი</span>
                <span className="font-bold text-slate-900">{severityInfo.labelKa}</span>
              </div>
            </div>
          </div>

          {/* Expert Summary Paragraph */}
          <div className="mb-6 font-sans">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">
              1. ექსპერტიზის შეჯამება და პირველადი დათვალიერების აქტი
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
              {report.damageSummary}
            </p>
          </div>

          {/* Detailed Itemized Appraisal Table */}
          <div className="mb-6 font-sans">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
              2. დაზიანებული დეტალების და სარემონტო სამუშაოების სპეციფიკაცია
            </h4>

            <div className="overflow-x-auto border border-slate-300 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-300">
                    <th className="p-2 w-8 text-center border-r border-slate-200">#</th>
                    <th className="p-2 border-r border-slate-200">დეტალის დასახელება</th>
                    <th className="p-2 border-r border-slate-200">ქმედება</th>
                    <th className="p-2 border-r border-slate-200 text-right">არჩეული ნაწილი</th>
                    <th className="p-2 border-r border-slate-200 text-right">გასწორება</th>
                    <th className="p-2 border-r border-slate-200 text-right">შეღებვა</th>
                    <th className="p-2 border-r border-slate-200 text-right">მონტაჟი</th>
                    <th className="p-2 text-right">სულ დეტალზე</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {report.damageItems.map((item, idx) => {
                    const isOrig = item.selectedOption !== 'patent';
                    const partCost = isOrig ? item.costOriginal : item.costPatent;
                    const labor = item.straightenCost + item.paintCost + item.installCost;
                    const itemTotal = partCost + labor;

                    return (
                      <tr key={item.id || idx} className="hover:bg-slate-50/80">
                        <td className="p-2 text-center border-r border-slate-200 text-slate-500 font-bold">
                          {idx + 1}
                        </td>
                        <td className="p-2 border-r border-slate-200">
                          <span className="font-extrabold text-slate-900 block">{item.partNameKa}</span>
                          <span className="text-[10px] text-slate-500">{item.damageDescription}</span>
                        </td>
                        <td className="p-2 border-r border-slate-200 font-semibold">
                          {item.actionKa}
                        </td>
                        <td className="p-2 border-r border-slate-200 text-right">
                          <span className="font-bold">{formatPrice(partCost, currency)}</span>
                          <span className="block text-[9px] text-slate-400">
                            ({isOrig ? 'ორიგინალი' : 'პატენტი'})
                          </span>
                        </td>
                        <td className="p-2 border-r border-slate-200 text-right">
                          {item.straightenCost > 0 ? formatPrice(item.straightenCost, currency) : '—'}
                        </td>
                        <td className="p-2 border-r border-slate-200 text-right">
                          {item.paintCost > 0 ? formatPrice(item.paintCost, currency) : '—'}
                        </td>
                        <td className="p-2 border-r border-slate-200 text-right">
                          {item.installCost > 0 ? formatPrice(item.installCost, currency) : '—'}
                        </td>
                        <td className="p-2 text-right font-black text-slate-950">
                          {formatPrice(itemTotal, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Subtotals & Labor Grand Total */}
          <div className="mb-8 font-sans bg-slate-50 p-4 rounded-xl border border-slate-300">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
              3. ხარჯთაღრიცხვის ფინანსური შეჯამება ({currency})
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px]">შერჩეული ნაწილების ჯამი</span>
                <span className="text-base font-extrabold text-slate-900">
                  {formatPrice(detailed.sumSelectedParts, currency)}
                </span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px]">სულ ხელობა (თუნუქი + ღებვა + აწყობა)</span>
                <span className="text-base font-extrabold text-slate-900">
                  {formatPrice(detailed.totalLabor, currency)}
                </span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px]">ალტერნატივა: 100% ორიგინალი</span>
                <span className="text-base font-bold text-indigo-700">
                  {formatPrice(detailed.totalOriginal, currency)}
                </span>
              </div>
              <div className="bg-indigo-900 text-white p-3 rounded-lg border border-indigo-950 shadow-xs">
                <span className="text-indigo-200 block text-[10px] font-bold uppercase">
                  საბოლოო სავარაუდო ხარჯი
                </span>
                <span className="text-lg font-black">
                  {formatPrice(detailed.customTotal, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Legal Notes & Disclaimer */}
          <div className="text-[10px] text-slate-500 font-sans leading-normal mb-8 pt-3 border-t border-slate-200">
            <p>
              * წინამდებარე დოკუმენტი არის AutoDamage AI-ის მიერ გენერირებული სამუშაო ვერსია და არ წარმოადგენს სერტიფიცირებული ექსპერტის ან სახელმწიფო ორგანოს ოფიციალურ დასკვნას. ფარული დაზიანებები (რომლებიც არ ჩანს ფოტომასალაზე) შესაძლოა დაზუსტდეს ავტომობილის დემონტაჟის შემდგომ.
            </p>
          </div>

          {/* Official Signature and Stamp Box */}
          <div className="pt-6 border-t-2 border-slate-900 font-sans">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
              {/* Appraiser Sign */}
              <div>
                <p className="text-xs font-bold text-slate-800 mb-1">ექსპერტ-შემფასებელი:</p>
                <p className="text-xs text-slate-600 mb-6">{appraiserName}</p>
                <div className="border-b border-slate-400 w-48"></div>
                <p className="text-[10px] text-slate-400 mt-1">(ხელმოწერა)</p>
              </div>

              {/* Draft Seal Placeholder */}
              <div className="flex flex-col items-center justify-center">
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-indigo-400 flex flex-col items-center justify-center text-center p-2 text-indigo-800">
                  <Shield className="w-5 h-5 opacity-60 mb-0.5" />
                  <span className="text-[8px] font-black uppercase tracking-wider leading-tight">
                    AUTODAMAGE AI
                  </span>
                  <span className="text-[7px] text-slate-500 mt-0.5">სამუშაო ვერსია — ოფიციალური ბეჭედი არ არის</span>
                </div>
              </div>

              {/* Client Sign */}
              <div className="text-left sm:text-right">
                <p className="text-xs font-bold text-slate-800 mb-1">შემკვეთი / მესაკუთრე:</p>
                <p className="text-xs text-slate-600 mb-6">{clientName}</p>
                <div className="border-b border-slate-400 w-48 ml-auto"></div>
                <p className="text-[10px] text-slate-400 mt-1">(ხელმოწერა)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

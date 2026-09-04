import React, { useState } from 'react';
import { X, Plus, Sparkles, Check, Wrench, ShieldAlert } from 'lucide-react';
import { Currency, DamageItem, DamageSeverity, PartCategory } from '../types';
import { PRESET_DAMAGE_PARTS, PresetPart } from '../data/marketOffers';
import { formatPrice } from '../utils/formatters';

interface AddPartModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPart: (part: DamageItem) => void;
  currency: Currency;
}

export const AddPartModal: React.FC<AddPartModalProps> = ({
  isOpen,
  onClose,
  onAddPart,
  currency,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<PresetPart | null>(null);

  // Form states
  const [partNameKa, setPartNameKa] = useState('');
  const [partNameEn, setPartNameEn] = useState('');
  const [category, setCategory] = useState<PartCategory>('body');
  const [severity, setSeverity] = useState<DamageSeverity>('moderate');
  const [action, setAction] = useState<'replace' | 'repair'>('replace');
  const [actionKa, setActionKa] = useState('შეცვლა');
  const [damageDescription, setDamageDescription] = useState('');
  const [costOriginal, setCostOriginal] = useState<number>(300);
  const [costPatent, setCostPatent] = useState<number>(120);
  const [straightenCost, setStraightenCost] = useState<number>(80);
  const [paintCost, setPaintCost] = useState<number>(100);
  const [installCost, setInstallCost] = useState<number>(40);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleApplyPreset = (preset: PresetPart) => {
    setSelectedPreset(preset);
    setPartNameKa(preset.partNameKa);
    setPartNameEn(preset.partName);
    setCategory(preset.category);
    setSeverity(preset.defaultSeverity);
    setAction(preset.defaultAction);
    setActionKa(preset.defaultActionKa);
    setCostOriginal(preset.costOriginal);
    setCostPatent(preset.costPatent);
    setStraightenCost(preset.straightenCost);
    setPaintCost(preset.paintCost);
    setInstallCost(preset.installCost);
    setNotes(preset.notesKa);
    setDamageDescription(`აღინიშნება დეფორმაცია/დაზიანება: ${preset.partNameKa}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partNameKa.trim()) return;

    const newItem: DamageItem = {
      id: `custom-part-${Date.now()}`,
      partName: partNameEn || partNameKa,
      partNameKa: partNameKa.trim(),
      partCategory: category,
      damageDescription: damageDescription.trim() || 'აღმოჩენილია დაზიანება შემოწმებისას',
      severity,
      action,
      actionKa,
      costOriginal: Number(costOriginal) || 0,
      costPatent: Number(costPatent) || 0,
      straightenCost: Number(straightenCost) || 0,
      paintCost: Number(paintCost) || 0,
      installCost: Number(installCost) || 0,
      selectedOption: 'original',
      notes: notes.trim() || undefined,
      costNewOem: Number(costOriginal) || 0,
      costAftermarket: Number(costPatent) || 0,
      laborCost: (Number(straightenCost) || 0) + (Number(paintCost) || 0) + (Number(installCost) || 0),
    };

    onAddPart(newItem);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full my-6 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-white">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                დაზიანებული დეტალის დამატება
              </h3>
              <p className="text-xs text-slate-500">
                აირჩიეთ მზა შაბლონი (ლანჟერონი, რადიატორი, აირბაგი...) ან შეიყვანეთ ხელით
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto max-h-[75vh] space-y-5">
          {/* Quick Presets Carousel/Grid */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              ხშირად დაზიანებული სპეციფიკური დეტალები (1-დაწკაპუნებით არჩევა):
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_DAMAGE_PARTS.map((preset, idx) => {
                const isSelected = selectedPreset?.partName === preset.partName;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer text-xs ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 text-indigo-950 font-bold ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold line-clamp-1">{preset.partNameKa.split('(')[0]}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      ორიგინალი: {formatPrice(preset.costOriginal, currency)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-4">
            {/* Part Name Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  დეტალის დასახელება ქართულად *
                </label>
                <input
                  type="text"
                  required
                  value={partNameKa}
                  onChange={(e) => setPartNameKa(e.target.value)}
                  placeholder="მაგ. ლანჟერონი, რადიატორი, აირბაგი..."
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ინგლისური დასახელება (სურვილისამებრ)
                </label>
                <input
                  type="text"
                  value={partNameEn}
                  onChange={(e) => setPartNameEn(e.target.value)}
                  placeholder="e.g. Radiator, Frame Rail..."
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
              </div>
            </div>

            {/* Category & Action */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">კატეგორია</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PartCategory)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
                >
                  <option value="body">ძარა / თუნუქი</option>
                  <option value="structural">ჩონჩხი / ლანჟერონი</option>
                  <option value="cooling">გაგრილება / რადიატორი</option>
                  <option value="lighting">განათება / ოპტიკა</option>
                  <option value="suspension">სავალი ნაწილი</option>
                  <option value="interior">სალონი / აირბაგი</option>
                  <option value="glass">მინა</option>
                  <option value="electronic">ელექტრონიკა</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ქმედება</label>
                <select
                  value={action}
                  onChange={(e) => {
                    const val = e.target.value as 'replace' | 'repair';
                    setAction(val);
                    setActionKa(val === 'replace' ? 'შეცვლა' : 'გასწორება/შეღებვა');
                  }}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
                >
                  <option value="replace">შეცვლა (ახალი ნაწილი)</option>
                  <option value="repair">გასწორება / აღდგენა</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-bold text-slate-700 mb-1">სიმძიმე</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as DamageSeverity)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
                >
                  <option value="minor">მსუბუქი</option>
                  <option value="moderate">საშუალო</option>
                  <option value="severe">მძიმე</option>
                  <option value="critical">კრიტიკული</option>
                </select>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                დაზიანების აღწერა
              </label>
              <input
                type="text"
                value={damageDescription}
                onChange={(e) => setDamageDescription(e.target.value)}
                placeholder="დეფორმაციის ხასიათი, ბზარები, გატეხილი სამაგრები..."
                className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            {/* Cost Breakdowns (ორიგინალი, პატენტი, გასწორება, შეღებვა, მონტაჟი) */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-900 block mb-3">
                ხარჯთაღრიცხვა ({currency}):
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    ორიგინალი OEM ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={costOriginal}
                    onChange={(e) => setCostOriginal(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white font-bold text-indigo-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    პატენტი/ტაივანი ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={costPatent}
                    onChange={(e) => setCostPatent(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white font-bold text-amber-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    გასწორება/თუნუქი ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={straightenCost}
                    onChange={(e) => setStraightenCost(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    შეღებვა/ლაქი ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={paintCost}
                    onChange={(e) => setPaintCost(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    დაშლა/აწყობა ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={installCost}
                    onChange={(e) => setInstallCost(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg bg-white font-medium"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <div className="bg-white p-2 rounded-lg border border-slate-200 text-center">
                    <span className="text-[10px] text-slate-400 block">ხელობის ჯამი</span>
                    <span className="text-xs font-bold text-slate-800">
                      {formatPrice(straightenCost + paintCost + installCost, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ექსპერტის შენიშვნა / რეკომენდაცია
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="მაგ. აუცილებელია სტენდზე შემოწმება, ორიგინალი პიროპატრონი..."
                className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              გაუქმება
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>დეტალის დამატება</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

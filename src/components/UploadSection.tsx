import React, { useState, useRef } from 'react';
import { 
  Camera, 
  Sparkles, 
  AlertCircle, 
  ChevronDown, 
  ChevronUp, 
  Check, 
  Car, 
  Plus, 
  Trash2, 
  Eye, 
  CheckCircle2, 
  Info,
  ArrowRight,
  ShieldCheck,
  Layers
} from 'lucide-react';
import { SAMPLE_CARS, SampleCar } from '../data/sampleCars';
import { Currency, PhotoSlotKey, VehiclePhoto } from '../types';

interface UploadSectionProps {
  onAnalyze: (payload: {
    images: Array<{
      base64: string;
      mimeType: string;
      slot: string;
      slotLabel: string;
    }>;
    additionalNotes?: string;
    carHint?: { make?: string; model?: string; year?: string };
  }) => Promise<void>;
  onSelectSample: (sample: SampleCar) => void;
  isLoading: boolean;
  currency: Currency;
  error: string | null;
  onClearError: () => void;
}

interface AngleSlotDef {
  key: PhotoSlotKey;
  titleKa: string;
  subtitleKa: string;
  recommended: boolean;
}

const DEFAULT_SLOTS: AngleSlotDef[] = [
  {
    key: 'front',
    titleKa: 'წინა მხარე',
    subtitleKa: 'შიტოკი, ფარები, კაპოტი, რადიატორი',
    recommended: true,
  },
  {
    key: 'rear',
    titleKa: 'უკანა მხარე',
    subtitleKa: 'უკანა შიტოკი, სტოპები, საბარგული',
    recommended: true,
  },
  {
    key: 'left',
    titleKa: 'მარცხენა მხარე',
    subtitleKa: 'კრილო, კარები, ზღურბლი (პაროგი)',
    recommended: true,
  },
  {
    key: 'right',
    titleKa: 'მარჯვენა მხარე',
    subtitleKa: 'კრილო, კარები, სარკე',
    recommended: true,
  },
  {
    key: 'detail',
    titleKa: 'დაზიანების ახლო კადრი',
    subtitleKa: 'ღრმა დეფორმაცია, გატეხილი ფარი ან ნაკაწრი',
    recommended: false,
  },
];

interface UploadedSlotItem {
  id: string;
  slot: PhotoSlotKey;
  slotLabel: string;
  base64: string;
  mimeType: string;
}

export const UploadSection: React.FC<UploadSectionProps> = ({
  onAnalyze,
  onSelectSample,
  isLoading,
  error,
  onClearError,
}) => {
  const [uploadedPhotos, setUploadedPhotos] = useState<Record<string, UploadedSlotItem>>({});
  const [extraPhotos, setExtraPhotos] = useState<UploadedSlotItem[]>([]);
  const [activeSlotForUpload, setActiveSlotForUpload] = useState<{ key: PhotoSlotKey; label: string } | null>(null);

  const [showCarDetails, setShowCarDetails] = useState(false);
  const [carMake, setCarMake] = useState('');
  const [carModel, setCarModel] = useState('');
  const [carYear, setCarYear] = useState('');
  const [notes, setNotes] = useState('');

  const singleSlotFileInputRef = useRef<HTMLInputElement>(null);
  const singleSlotCameraInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  // Normalize photos before sending them to the API. Large phone photos can easily
  // exceed the request limit and waste Gemini input tokens, so resize them client-side.
  const readFileAsBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

    if (!allowedTypes.has(file.type)) {
      return Promise.reject(new Error('მხარდაჭერილია მხოლოდ JPG, PNG და WebP ფოტოები.'));
    }

    if (file.size > 15 * 1024 * 1024) {
      return Promise.reject(new Error('ერთი ფოტოს მაქსიმალური ზომაა 15 MB.'));
    }

    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        try {
          const maxDimension = 1600;
          const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
          const width = Math.max(1, Math.round(image.naturalWidth * scale));
          const height = Math.max(1, Math.round(image.naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('ფოტოს დამუშავება ვერ მოხერხდა.');
          ctx.drawImage(image, 0, 0, width, height);

          const base64 = canvas.toDataURL('image/jpeg', 0.82);
          resolve({ base64, mimeType: 'image/jpeg' });
        } catch (error) {
          reject(error);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('ფოტოს წაკითხვა ვერ მოხერხდა.'));
      };
      image.src = objectUrl;
    });
  };

  // Trigger file picker for a specific slot
  const handleTriggerSlotUpload = (key: PhotoSlotKey, label: string) => {
    setActiveSlotForUpload({ key, label });
    onClearError();
    singleSlotFileInputRef.current?.click();
  };

  const handleTriggerSlotCamera = (key: PhotoSlotKey, label: string) => {
    setActiveSlotForUpload({ key, label });
    onClearError();
    singleSlotCameraInputRef.current?.click();
  };

  // Handle single file selected for slot
  const handleSingleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !activeSlotForUpload) return;
    const file = e.target.files[0];
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('მხარდაჭერილია მხოლოდ JPG, PNG და WebP ფოტოები.');
      return;
    }

    try {
      const { base64, mimeType } = await readFileAsBase64(file);
      const item: UploadedSlotItem = {
      id: `slot-${activeSlotForUpload.key}-${Date.now()}`,
      slot: activeSlotForUpload.key,
      slotLabel: activeSlotForUpload.label,
      base64,
      mimeType,
    };

    setUploadedPhotos((prev) => ({
      ...prev,
      [activeSlotForUpload.key]: item,
    }));

    e.target.value = '';
    setActiveSlotForUpload(null);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'ფოტოს დამუშავება ვერ მოხერხდა.');
    }
  };

  // Handle multi-file bulk drop/upload
  const handleBulkFiles = async (files: FileList | File[]) => {
    onClearError();
    const availableSlots = DEFAULT_SLOTS.map((s) => s.key);

    const newPhotos = { ...uploadedPhotos };
    const newExtras = [...extraPhotos];

    for (let i = 0; i < files.length; i++) {
      if (Object.keys(newPhotos).length + newExtras.length >= 8) break;
      const file = files[i];
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) continue;

      let base64: string;
      let mimeType: string;
      try {
        ({ base64, mimeType } = await readFileAsBase64(file));
      } catch (error) {
        alert(error instanceof Error ? error.message : 'ფოტოს დამუშავება ვერ მოხერხდა.');
        continue;
      }

      // Find first unfilled default slot
      const unfilled = availableSlots.find((k) => !newPhotos[k]);
      if (unfilled) {
        const slotDef = DEFAULT_SLOTS.find((s) => s.key === unfilled)!;
        newPhotos[unfilled] = {
          id: `slot-${unfilled}-${Date.now()}-${i}`,
          slot: unfilled,
          slotLabel: slotDef.titleKa,
          base64,
          mimeType,
        };
      } else {
        // Put in extra photos
        newExtras.push({
          id: `extra-${Date.now()}-${i}`,
          slot: 'detail',
          slotLabel: `დამატებითი კადრი #${newExtras.length + 1}`,
          base64,
          mimeType,
        });
      }
    }

    setUploadedPhotos(newPhotos);
    setExtraPhotos(newExtras);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleBulkFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveSlotPhoto = (slotKey: string) => {
    setUploadedPhotos((prev) => {
      const copy = { ...prev };
      delete copy[slotKey];
      return copy;
    });
  };

  const handleRemoveExtraPhoto = (id: string) => {
    setExtraPhotos((prev) => prev.filter((item) => item.id !== id));
  };

  // Gather all photos for analysis
  const totalPhotosCount = Object.keys(uploadedPhotos).length + extraPhotos.length;

  const handleSubmit = async () => {
    if (totalPhotosCount === 0) {
      alert('გთხოვთ ატვირთოთ ავტომობილის ფოტოები ყველა მხრიდან.');
      return;
    }

    const payloadImages: Array<{ base64: string; mimeType: string; slot: string; slotLabel: string }> = [
      ...Object.values(uploadedPhotos),
      ...extraPhotos,
    ].map((item) => ({
      base64: item.base64,
      mimeType: item.mimeType,
      slot: item.slot,
      slotLabel: item.slotLabel,
    }));

    await onAnalyze({
      images: payloadImages,
      additionalNotes: notes.trim() || undefined,
      carHint:
        carMake || carModel || carYear
          ? {
              make: carMake.trim() || undefined,
              model: carModel.trim() || undefined,
              year: carYear.trim() || undefined,
            }
          : undefined,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-10">
      {/* Hidden file inputs */}
      <input
        ref={singleSlotFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleSingleFileInput}
      />
      <input
        ref={singleSlotCameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={handleSingleFileInput}
      />
      <input
        ref={multiFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleBulkFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Intro Header */}
      <div className="text-center mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          სრულფასოვანი მრავალკუთხიანი ექსპერტიზა
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
          ავტომობილის დაზიანების AI შეფასება
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
          ზუსტი ხარჯთაღრიცხვისთვის ფოტოები უნდა იყოს{' '}
          <strong className="text-slate-900">ყველა მხრიდან გადაღებული</strong> და კარგად ჩანდეს
          დაზიანებული დეტალები. AI შეაფასებს თითოეულ დეტალს ცალ-ცალკე (კრილო, შიტოკი, ფარი, კაპოტი და ა.შ.).
        </p>
      </div>

      {/* Mandatory Multi-Angle Banner */}
      <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 sm:p-5 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span>მთავარი მოთხოვნა: გადაიღეთ ყველა მხრიდან</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-full">
                სრული დათვალიერება
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              რაც უფრო მკაფიოდ ჩანს 4 ძირითადი მხარე და ახლო კადრები, მით უფრო ზუსტად განისაზღვრება
              ორიგინალის ფასი, პატენტის/ტაივანის ფასი, გასწორება (თუნუქი) და შეღებვა.
            </p>
          </div>
        </div>

        {/* Quick bulk upload button */}
        <button
          type="button"
          onClick={() => multiFileInputRef.current?.click()}
          className="shrink-0 px-4 py-2.5 bg-white hover:bg-slate-50 border border-indigo-300 text-indigo-700 font-semibold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
        >
          <Layers className="w-4 h-4 text-indigo-600" />
          <span>ფოტოების ერთად ატვირთვა</span>
        </button>
      </div>

      {/* Drag & Drop Multi-Angle Grid */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900">სავალდებულო და რეკომენდებული რაკურსები</span>
            <span className="text-xs text-slate-500">
              ({totalPhotosCount} ფოტო მონიშნულია)
            </span>
          </div>
          {totalPhotosCount > 0 && (
            <button
              onClick={() => {
                setUploadedPhotos({});
                setExtraPhotos([]);
              }}
              className="text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
            >
              ყველას გასუფთავება
            </button>
          )}
        </div>

        {/* 5 Guided Angle Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {DEFAULT_SLOTS.map((slot) => {
            const uploaded = uploadedPhotos[slot.key];

            return (
              <div
                key={slot.key}
                className={`relative rounded-2xl border transition-all overflow-hidden flex flex-col ${
                  uploaded
                    ? 'border-indigo-300 bg-white shadow-xs ring-2 ring-indigo-500/20'
                    : 'border-dashed border-slate-300 bg-slate-50/70 hover:bg-slate-100/70 hover:border-slate-400'
                }`}
              >
                {uploaded ? (
                  /* Filled slot thumbnail view */
                  <div className="p-3 flex flex-col h-full">
                    <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 mb-2.5 group">
                      <img
                        src={uploaded.base64}
                        alt={slot.titleKa}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTriggerSlotUpload(slot.key, slot.titleKa)}
                          className="px-2.5 py-1.5 bg-white text-slate-800 text-xs font-semibold rounded-lg shadow-sm hover:bg-slate-100"
                        >
                          შეცვლა
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSlotPhoto(slot.key)}
                          className="p-1.5 bg-rose-600 text-white rounded-lg shadow-sm hover:bg-rose-700"
                          title="წაშლა"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
                        <CheckCircle2 className="w-3 h-3" />
                        ატვირთულია
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-auto">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{slot.titleKa}</h4>
                        <p className="text-[11px] text-slate-500 truncate max-w-[180px]">
                          {slot.subtitleKa}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlotPhoto(slot.key)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-lg"
                        title="წაშლა"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Empty slot view */
                  <div className="p-4 flex flex-col justify-between h-full min-h-[170px]">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-slate-900">{slot.titleKa}</span>
                        {slot.recommended && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full">
                            აუცილებელია
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mb-3 leading-tight">
                        {slot.subtitleKa}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 mt-auto">
                      <button
                        type="button"
                        onClick={() => handleTriggerSlotUpload(slot.key, slot.titleKa)}
                        className="flex-1 py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                      >
                        <Car className="w-3.5 h-3.5 text-indigo-600" />
                        ფაილიდან
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerSlotCamera(slot.key, slot.titleKa)}
                        className="py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        title="კამერით გადაღება"
                      >
                        <Camera className="w-3.5 h-3.5 text-slate-600" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Extra Detail Photos Card */}
          <div className="rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/40 p-4 flex flex-col justify-between min-h-[170px]">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-indigo-950">+ დამატებითი კადრები</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">
                  დეტალები
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mb-3 leading-tight">
                ჩაამატეთ გატეხილი ფარის, ნაკაწრის ან შიდა ძრავის განყოფილების ახლო ფოტოები.
              </p>
            </div>

            <button
              type="button"
              onClick={() => multiFileInputRef.current?.click()}
              className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              დაამატეთ მეტი ფოტო
            </button>
          </div>
        </div>

        {/* Extra photos strip if any */}
        {extraPhotos.length > 0 && (
          <div className="mt-4 p-3 bg-white rounded-xl border border-slate-200">
            <h5 className="text-xs font-bold text-slate-700 mb-2">
              დამატებითი ახლო კადრები ({extraPhotos.length})
            </h5>
            <div className="flex flex-wrap gap-2.5">
              {extraPhotos.map((extra) => (
                <div key={extra.id} className="relative group w-20 h-16 rounded-lg overflow-hidden border border-slate-200">
                  <img src={extra.base64} alt="Extra" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveExtraPhoto(extra.id)}
                    className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Error notification */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-bold text-rose-900">შეცდომა ანალიზისას</h4>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <button
            onClick={onClearError}
            className="text-xs font-semibold text-rose-700 hover:underline"
          >
            დახურვა
          </button>
        </div>
      )}

      {/* Optional Vehicle Details Accordion */}
      <div className="bg-white rounded-2xl border border-slate-200 mb-8 overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setShowCarDetails(!showCarDetails)}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                ავტომობილის მოდელის დაზუსტება (არასავალდებულო)
              </h3>
              <p className="text-[11px] text-slate-500">
                თუ იცით მარკა, მოდელი და წელი, AI კიდევ უფრო ზუსტ ფასებს გამოითვლის
              </p>
            </div>
          </div>
          {showCarDetails ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showCarDetails && (
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  მარკა (მაგ. Toyota, BMW)
                </label>
                <input
                  type="text"
                  placeholder="მაგ. Toyota"
                  value={carMake}
                  onChange={(e) => setCarMake(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  მოდელი (მაგ. Camry, 330i)
                </label>
                <input
                  type="text"
                  placeholder="მაგ. Camry"
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  გამოშვების წელი
                </label>
                <input
                  type="text"
                  placeholder="მაგ. 2021"
                  value={carYear}
                  onChange={(e) => setCarYear(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                დამატებითი შენიშვნები / ფარული დეტალები
              </label>
              <textarea
                rows={2}
                placeholder="მაგ. რადიატორიდან ანტიფრიზი იღვრება, შიდა სამაგრიც გატეხილია..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Main Analyze Action Button */}
      <div className="flex flex-col items-center mb-12">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={totalPhotosCount === 0 || isLoading}
          className={`w-full sm:w-auto min-w-[280px] px-8 py-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-3 shadow-lg transition-all cursor-pointer ${
            totalPhotosCount === 0 || isLoading
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5'
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>მიმდინარეობს ყველა რაკურსის ექსპერტიზა...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-indigo-200" />
              <span>
                {totalPhotosCount === 0
                  ? 'ატვირთეთ ფოტოები შესაფასებლად'
                  : `დაზიანებების შეფასება (${totalPhotosCount} ფოტო)`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
        <p className="text-xs text-slate-500 mt-2 text-center">
          შეფასდება თითოეული დეტალი ცალ-ცალკე: ორიგინალი, პატენტი, გასწორება, შეღებვა
        </p>
      </div>

      {/* 1-Click Samples Section */}
      <div className="border-t border-slate-200 pt-8">
        <div className="text-center mb-6">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            ან გამოსცადეთ მზა მრავალკუთხიანი მაგალითები (1-Click Demo)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            ნახეთ როგორ აფასებს AI კრილოს, შიტოკს, ფარს, კაპოტს და სხვა დეტალებს
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAMPLE_CARS.map((sample) => (
            <div
              key={sample.id}
              onClick={() => onSelectSample(sample)}
              className="group bg-white rounded-2xl border border-slate-200 p-4 hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer flex gap-4 items-center"
            >
              <div className="relative w-28 h-20 rounded-xl overflow-hidden bg-slate-900 shrink-0">
                <img
                  src={sample.imageUrl}
                  alt={sample.titleKa}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute bottom-1 right-1 bg-black/70 text-[9px] text-white px-1.5 py-0.5 rounded font-bold">
                  {sample.report.photos.length} რაკურსი
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
                    {sample.badgeKa}
                  </span>
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                  {sample.titleKa}
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                  {sample.descriptionKa}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  ShoppingBag,
  ExternalLink,
  Phone,
  Tag,
  CheckCircle,
  Star,
  Sparkles,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  Send,
  MessageCircle,
  Copy,
  Clock,
  Layers,
  MapPin
} from 'lucide-react';
import { AnalysisReport, Currency, DamageItem, PartMarketOffer, OfferTier } from '../types';
import { OFFICIAL_PROMOS, generateOffersForPart } from '../data/marketOffers';
import { formatPrice } from '../utils/formatters';

interface MarketplaceDealsProps {
  report: AnalysisReport;
  currency: Currency;
}

export const MarketplaceDeals: React.FC<MarketplaceDealsProps> = ({ report, currency }) => {
  const [selectedTierFilter, setSelectedTierFilter] = useState<'all' | OfferTier>('all');
  const [selectedPartId, setSelectedPartId] = useState<string>('all');
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState<boolean>(false);
  const [quoteSent, setQuoteSent] = useState<boolean>(false);
  const [copiedVoucher, setCopiedVoucher] = useState<string | null>(null);

  // Quote form state
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerCity, setCustomerCity] = useState<string>('თბილისი');
  const [preferredTier, setPreferredTier] = useState<string>('mix');

  // Collect all offers for damaged parts
  const allDamageItems = report.damageItems || [];
  
  const allOffers = allDamageItems.flatMap((item) => {
    const offers = generateOffersForPart(item, currency);
    return offers.map((off) => ({
      ...off,
      partItem: item,
    }));
  });

  const filteredOffers = allOffers.filter((off) => {
    if (selectedTierFilter !== 'all' && off.tier !== selectedTierFilter) return false;
    if (selectedPartId !== 'all' && off.partItem.id !== selectedPartId) return false;
    return true;
  });

  const handleCopyVoucher = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedVoucher(code);
    setTimeout(() => setCopiedVoucher(null), 2500);
  };

  const handleSendWhatsAppQuote = () => {
    const partsList = allDamageItems
      .map((it) => `• ${it.partNameKa} (${it.selectedOption === 'original' ? 'ორიგინალი' : 'პატენტი'})`)
      .join('\n');

    const msg = `გამარჯობა, მსურს ფასის შემოთავაზების მიღება ავტონაწილებზე AutoDamage AI პლატფორმიდან:
ავტომობილი: ${report.vehicle.make} ${report.vehicle.model} (${report.vehicle.yearRange})
VIN: ${report.vehicle.vin || 'დაზუსტდება'}
ქალაქი: ${customerCity}
მომხმარებელი: ${customerName || 'დაინტერესებული პირი'} (${customerPhone || 'ტელეფონი'})

საჭირო დეტალები:
${partsList}
    `.trim();

    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    setQuoteSent(true);
  };

  return (
    <div className="space-y-8">
      {/* Marketplace Intro & Banner */}
      <div className="bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute -right-16 -bottom-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-bold px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                საბაზრო შეფასებები — დემო რეჟიმი
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              შეიძინეთ დაზიანებული ნაწილები საუკეთესო ფასად
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              აქ ნაჩვენები ფასები არის AI-ის საორიენტაციო შეფასებები. ისინი არ ამოწმებს რეალურ მარაგს, მიმდინარე ფასს, რეიტინგს ან პარტნიორულ სტატუსს.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setIsQuoteModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-98"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>ყველა ნაწილის ერთიანად შეკვეთა</span>
            </button>
          </div>
        </div>
      </div>

      {/* Featured Partner Ads (4 Official Sponsors) */}
      {OFFICIAL_PROMOS.length > 0 && <div>
        <div className="flex items-center justify-between mb-4 px-1">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Tag className="w-4 h-4 text-indigo-600" />
            საბაზრო შეთავაზებების ინტეგრაცია
          </h3>
          <span className="text-[11px] text-slate-400 font-medium">Live ინტეგრაცია დაგეგმილია</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {OFFICIAL_PROMOS.map((promo) => (
            <div
              key={promo.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {promo.tagKa}
                  </span>
                  <span className="text-[11px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {promo.discountKa}
                  </span>
                </div>

                <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {promo.storeName}
                </h4>
                <p className="text-xs font-semibold text-slate-700 mt-1">
                  {promo.titleKa}
                </p>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {promo.descriptionKa}
                </p>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <a
                  href={`tel:${promo.contactNumber.replace(/[^0-9]/g, '')}`}
                  className="flex items-center gap-1 text-[11px] font-bold text-slate-700 hover:text-indigo-600"
                >
                  <Phone className="w-3 h-3 text-indigo-500" />
                  <span>{promo.contactNumber.split('/')[0]}</span>
                </a>

                <a
                  href={promo.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg bg-slate-100 group-hover:bg-indigo-600 group-hover:text-white text-slate-600 transition-colors"
                  title="საიტზე გადასვლა"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>}

      {/* Filter & Live Match Section */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              შეთავაზებები თქვენი ავტომობილის დაზიანებულ დეტალებზე
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ნაპოვნია <strong className="text-indigo-600">{filteredOffers.length}</strong> შეთავაზება {allDamageItems.length} დეტალზე
            </p>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter by Part */}
            <select
              value={selectedPartId}
              onChange={(e) => setSelectedPartId(e.target.value)}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">ყველა დეტალი ({allDamageItems.length})</option>
              {allDamageItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.partNameKa}
                </option>
              ))}
            </select>

            {/* Filter by Tier */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setSelectedTierFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedTierFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ყველა
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('original_oem')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedTierFilter === 'original_oem'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ორიგინალი (OEM)
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('taiwan_patent')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedTierFilter === 'taiwan_patent'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                პატენტი / ტაივანი
              </button>
              <button
                type="button"
                onClick={() => setSelectedTierFilter('used_dismantled')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  selectedTierFilter === 'used_dismantled'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                მეორადი (დაშლილები)
              </button>
            </div>
          </div>
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOffers.map((offer) => (
            <div
              key={offer.id}
              className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 transition-all bg-white hover:bg-slate-50/50 flex flex-col justify-between group shadow-2xs"
            >
              <div>
                {/* Part Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      დეტალი:
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {offer.partItem.partNameKa}
                    </h4>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      offer.tier === 'original_oem'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : offer.tier === 'taiwan_patent'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {offer.tierLabelKa}
                  </span>
                </div>

                {/* Store Name & City */}
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 my-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{offer.storeName}</span>
                    {offer.rating > 0 && (
                      <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                        <Star className="w-3 h-3 fill-amber-400" />
                        <span>{offer.rating}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">{offer.address}</span>
                  </p>
                </div>

                {/* Availability & Promo */}
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{offer.availability}</span>
                  </div>
                  {offer.discountPromo && (
                    <div className="flex items-center justify-between text-[11px] text-indigo-700 bg-indigo-50/70 px-2 py-1 rounded-md">
                      <span className="font-semibold">{offer.discountPromo}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyVoucher(offer.discountPromo || '')}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer flex items-center gap-0.5"
                      >
                        <Copy className="w-2.5 h-2.5" />
                        <span>{copiedVoucher === offer.discountPromo ? 'კოპირებულია' : 'კოპირება'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Price & Action Button */}
              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">ფასი</span>
                  <span className="text-base font-black text-slate-900">
                    {formatPrice(offer.price, currency)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {offer.phone && (
                    <a
                      href={`tel:${offer.phone}`}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                      title={`დარეკვა: ${offer.phone}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {offer.websiteUrl && (
                    <a
                      href={offer.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors flex items-center gap-1 shadow-2xs"
                    >
                      <span>შეკვეთა</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 1-Click Multi-Part Quote Modal */}
      {isQuoteModalOpen && (
        <div
          onClick={() => setIsQuoteModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500 text-slate-950">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    ფასის მოთხოვნა ყველა ნაწილზე ერთად
                  </h3>
                  <p className="text-xs text-slate-500">
                    ავტომობილი: {report.vehicle.make} {report.vehicle.model}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsQuoteModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 text-xs"
              >
                ✕
              </button>
            </div>

            {quoteSent ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                <h4 className="text-base font-bold text-slate-900">მოთხოვნა მომზადებულია!</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  თქვენი ავტომობილის დეტალების სია გაიხსნა WhatsApp-ში. ამ ვერსიაში პარტნიორ მაღაზიებთან ავტომატური გაგზავნა არ ხდება.
                </p>
                <button
                  onClick={() => {
                    setQuoteSent(false);
                    setIsQuoteModalOpen(false);
                  }}
                  className="mt-5 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
                >
                  დახურვა
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    თქვენი სახელი და გვარი
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="მაგ. გიორგი ბერიძე"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    საკონტაქტო ტელეფონის ნომერი *
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="599 00 00 00"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ქალაქი</label>
                    <select
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
                    >
                      <option value="თბილისი">თბილისი</option>
                      <option value="ბათუმი">ბათუმი</option>
                      <option value="ქუთაისი">ქუთაისი</option>
                      <option value="რუსთავი">რუსთავი</option>
                      <option value="რეგიონი">სხვა რეგიონი</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      სასურველი ნაწილები
                    </label>
                    <select
                      value={preferredTier}
                      onChange={(e) => setPreferredTier(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
                    >
                      <option value="mix">შერჩეული კომბინაცია</option>
                      <option value="original">მხოლოდ ორიგინალი (OEM)</option>
                      <option value="patent">მხოლოდ ტაივანი (ბიუჯეტური)</option>
                      <option value="used">მეორადი დაშლილები</option>
                    </select>
                  </div>
                </div>

                {/* Parts Preview in Quote */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-600 block mb-1">
                    მოთხოვნაში შემავალი დეტალები ({allDamageItems.length}):
                  </span>
                  <div className="max-h-28 overflow-y-auto space-y-1 text-xs text-slate-700 pr-1">
                    {allDamageItems.map((it, i) => (
                      <div key={i} className="flex justify-between">
                        <span>• {it.partNameKa}</span>
                        <span className="font-semibold text-slate-500">
                          {it.selectedOption === 'original' ? 'ორიგინალი' : 'პატენტი'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSendWhatsAppQuote}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>მოთხოვნის მომზადება (WhatsApp)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

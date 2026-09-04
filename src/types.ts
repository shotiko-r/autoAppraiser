export type Currency = 'USD' | 'GEL' | 'EUR';

export type DamageSeverity = 'minor' | 'moderate' | 'severe' | 'critical';

export type PartCategory = 
  | 'body' 
  | 'lighting' 
  | 'glass' 
  | 'cooling' 
  | 'suspension' 
  | 'structural' 
  | 'interior'
  | 'electronic';

export type PhotoSlotKey = 'front' | 'rear' | 'left' | 'right' | 'detail' | 'other';

export interface VehiclePhoto {
  id: string;
  slot: PhotoSlotKey;
  slotLabelKa: string;
  dataUrl: string;
  mimeType: string;
}

export type OfferTier = 'original_oem' | 'taiwan_patent' | 'used_dismantled';

export interface PartMarketOffer {
  id: string;
  storeName: string; // e.g. "Tegeta Motors", "ამბოლი (Amboli)", "ელიავას ბაზრობა", "ისნის დაშლილები", "AutoMall / Parts.ge"
  storeLogoUrl?: string;
  city: string; // "თბილისი", "ბათუმი", "ქუთაისი"
  tier: OfferTier;
  tierLabelKa: string; // "ახალი ორიგინალი", "პატენტი (ტაივანი)", "მეორადი ორიგინალი"
  price: number;
  currency: Currency;
  availability: string; // "მარაგშია (ადგილზე)", "1-2 დღეში", "ჩამოტანა 5-7 დღე"
  rating: number; // e.g. 4.9
  reviewCount: number;
  phone: string;
  address: string;
  websiteUrl?: string;
  discountPromo?: string; // e.g. "-10% AUTO-AI კოდით"
  isOfficialPartner?: boolean;
}

export interface DamageItem {
  id: string;
  partName: string; // e.g. "Front Bumper"
  partNameKa: string; // e.g. "შიტოკი (წინა ბამპერი)"
  partCategory: PartCategory;
  damageDescription: string;
  severity: DamageSeverity;
  action: 'replace' | 'repair';
  actionKa: string; // "შეცვლა" ან "გასწორება/აღდგენა"
  
  // Specific user requirements:
  costOriginal: number; // ორიგინალი (მაგ. 500$)
  costPatent: number;   // პატენტი / ტაივანი (მაგ. 200$)
  straightenCost: number; // გასწორება (თუნუქი) (მაგ. 80$)
  paintCost: number;      // შეღებვა (მაგ. 100$)
  installCost: number;    // დაშლა/აწყობა / მონტაჟი (მაგ. 40$)
  
  selectedOption: 'original' | 'patent'; // user choice for this part
  notes?: string;
  marketOffers?: PartMarketOffer[];

  // Compatibility fields
  costNewOem?: number;
  costUsedOem?: number;
  costAftermarket?: number;
  laborCost?: number;
  selectedTier?: string;
}

export interface LaborBreakdown {
  bodywork: number; // გასწორება (თუნუქი)
  painting: number; // შეღებვა
  disassemblyAssembly: number; // დაშლა-აწყობა
  mechanicalAlignment: number; // გეომეტრია / მექანიკა / ლანჟერონი
  totalLabor: number;
}

export interface VehicleInfo {
  make: string;
  model: string;
  yearRange: string;
  bodyColor: string;
  bodyType: string;
  confidence: 'high' | 'medium' | 'low';
  // Official act appraisal fields:
  vin?: string;
  licensePlate?: string;
  clientName?: string;
  appraiserName?: string;
  actNumber?: string;
  mileage?: string;
  inspectionDate?: string;
}

export interface MarketplacePromo {
  id: string;
  storeName: string;
  titleKa: string;
  descriptionKa: string;
  tagKa: string;
  discountKa: string;
  contactNumber: string;
  websiteUrl: string;
  badgeType: 'official' | 'discount' | 'express';
  bgColor: string;
}

export interface AnalysisReport {
  id: string;
  timestamp: number;
  photos: VehiclePhoto[];
  imageUrl?: string;
  vehicle: VehicleInfo;
  overallSeverity: DamageSeverity;
  isDrivable: boolean;
  drivabilityNotes: string;
  estimatedDaysToRepair: string;
  damageSummary: string;
  damageItems: DamageItem[];
  laborBreakdown: LaborBreakdown;
  safetyWarnings: string[];
  recommendations: string[];
  currency: Currency;
}

export interface AnalyzeRequest {
  images?: Array<{
    base64: string;
    mimeType: string;
    slot: string;
    slotLabel: string;
  }>;
  imageBase64?: string;
  mimeType?: string;
  additionalNotes?: string;
  carHint?: {
    make?: string;
    model?: string;
    year?: string;
  };
  currency?: Currency;
}

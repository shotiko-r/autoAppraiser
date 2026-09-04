import { Currency, MarketplacePromo, PartMarketOffer, DamageItem, PartCategory, DamageSeverity } from '../types';

export const OFFICIAL_PROMOS: MarketplacePromo[] = [];


// Presets for quickly adding missing parts
export interface PresetPart {
  partName: string;
  partNameKa: string;
  category: PartCategory;
  defaultSeverity: DamageSeverity;
  defaultAction: 'replace' | 'repair';
  defaultActionKa: string;
  costOriginal: number;
  costPatent: number;
  straightenCost: number;
  paintCost: number;
  installCost: number;
  notesKa: string;
}

export const PRESET_DAMAGE_PARTS: PresetPart[] = [
  {
    partName: 'Front Frame Rail / Apron (Langeron)',
    partNameKa: 'ლანჟერონი (წინა ჩონჩხი / გეომეტრია)',
    category: 'structural',
    defaultSeverity: 'critical',
    defaultAction: 'repair',
    defaultActionKa: 'სტენდზე გაჭიმვა / გასწორება',
    costOriginal: 600,
    costPatent: 0,
    straightenCost: 250,
    paintCost: 80,
    installCost: 100,
    notesKa: 'მოითხოვს რობოტზე/სტენდზე გეომეტრიის ლაზერულ გასწორებას. პატენტი არ არსებობს.',
  },
  {
    partName: 'Radiator Support (Tie Bar / "TV")',
    partNameKa: 'რადიატორის ჩარჩო ("ტელევიზორი")',
    category: 'structural',
    defaultSeverity: 'severe',
    defaultAction: 'replace',
    defaultActionKa: 'შეცვლა',
    costOriginal: 350,
    costPatent: 130,
    straightenCost: 60,
    paintCost: 50,
    installCost: 70,
    notesKa: 'პლასტმასის ან რკინის ჩარჩო; დეფორმაციისას ფარები და რადიატორი ზის არასწორად.',
  },
  {
    partName: 'Engine Cooling Radiator',
    partNameKa: 'ძრავის გაგრილების რადიატორი',
    category: 'cooling',
    defaultSeverity: 'severe',
    defaultAction: 'replace',
    defaultActionKa: 'შეცვლა',
    costOriginal: 280,
    costPatent: 110,
    straightenCost: 0,
    paintCost: 0,
    installCost: 50,
    notesKa: 'გაჟონვისას მანქანის დაქოქვა დაუშვებელია - ძრავის გადახურების მაღალი რისკი.',
  },
  {
    partName: 'AC Condenser',
    partNameKa: 'კონდიციონერის რადიატორი (კონდენსორი)',
    category: 'cooling',
    defaultSeverity: 'moderate',
    defaultAction: 'replace',
    defaultActionKa: 'შეცვლა + ფრეონის დატუმბვა',
    costOriginal: 220,
    costPatent: 95,
    straightenCost: 0,
    paintCost: 0,
    installCost: 40,
    notesKa: 'საჭიროებს ფრეონით ხელახლა შევსებას შეცვლის შემდეგ.',
  },
  {
    partName: 'Driver Steering Wheel Airbag',
    partNameKa: 'საჭის აირბაგი (უსაფრთხოების ბალიში)',
    category: 'interior',
    defaultSeverity: 'critical',
    defaultAction: 'replace',
    defaultActionKa: 'ახლის დაყენება + პროგრამირება',
    costOriginal: 450,
    costPatent: 180,
    straightenCost: 0,
    paintCost: 0,
    installCost: 60,
    notesKa: 'უსაფრთხოებისთვის მკაცრად რეკომენდებულია ორიგინალი პიროპატრონით.',
  },
  {
    partName: 'Front Suspension Control Arm & Strut',
    partNameKa: 'სავალი ნაწილი (ამორტიზატორი, რიჩაგი, ტიაგა)',
    category: 'suspension',
    defaultSeverity: 'severe',
    defaultAction: 'replace',
    defaultActionKa: 'შეცვლა + თვლების შეყრა (რაზვალი)',
    costOriginal: 320,
    costPatent: 140,
    straightenCost: 0,
    paintCost: 0,
    installCost: 50,
    notesKa: 'დარტყმის შედეგად მოხრილი რიჩაგი არ სწორდება, მოითხოვს შეცვლას და რაზვალს.',
  },
  {
    partName: 'Side Mirror Assembly',
    partNameKa: 'გვერდითი სარკე (სრული კომპლექტი)',
    category: 'body',
    defaultSeverity: 'moderate',
    defaultAction: 'replace',
    defaultActionKa: 'შეცვლა + შეღებვა',
    costOriginal: 250,
    costPatent: 90,
    straightenCost: 0,
    paintCost: 40,
    installCost: 25,
    notesKa: 'გასათვალისწინებელია ელექტრო დაკეცვა, გათბობა და BSM (უსინათლო ზონის) სენსორი.',
  },
  {
    partName: 'Fender Liner (Inner Splash Shield)',
    partNameKa: 'პადკრილნიკი (ფრთის დამცავი პლასტმასი)',
    category: 'body',
    defaultSeverity: 'minor',
    defaultAction: 'replace',
    defaultActionKa: 'შეცვლა',
    costOriginal: 70,
    costPatent: 25,
    straightenCost: 0,
    paintCost: 0,
    installCost: 15,
    notesKa: 'იცავს ძრავის განყოფილებას და ნისლსაწინააღმდეგო ფარების გაყვანილობას წყლისგან.',
  },
  {
    partName: 'Rocker Panel / Side Sill',
    partNameKa: 'ზღურბლი (პაროგი)',
    category: 'body',
    defaultSeverity: 'severe',
    defaultAction: 'repair',
    defaultActionKa: 'გასწორება სპოტერით + შეღებვა',
    costOriginal: 300,
    costPatent: 100,
    straightenCost: 120,
    paintCost: 120,
    installCost: 40,
    notesKa: 'მზიდი ელემენტია; იჭიმება სპოტერით ან იჭრება და იცვლება დონორიდან.',
  },
];

// These are estimates only. They are intentionally not presented as live inventory,
// partner offers, ratings, discounts, or confirmed store prices.
export function generateOffersForPart(item: DamageItem, currency: Currency): PartMarketOffer[] {
  const orig = Math.max(0, Number(item.costOriginal) || 0);
  const patent = Math.max(0, Number(item.costPatent) || 0);

  return [
    {
      id: `estimate-oem-${item.id}`,
      storeName: 'საბაზრო შეფასება — OEM',
      city: 'საქართველო — საორიენტაციო',
      tier: 'original_oem',
      tierLabelKa: 'ახალი ორიგინალი (OEM)',
      price: orig,
      currency,
      availability: 'Live მარაგი/ფასი არ არის შემოწმებული',
      rating: 0,
      reviewCount: 0,
      phone: '',
      address: 'ფასი წარმოადგენს AI-ის საორიენტაციო შეფასებას',
      isOfficialPartner: false,
    },
    {
      id: `estimate-patent-${item.id}`,
      storeName: 'საბაზრო შეფასება — ანალოგი',
      city: 'საქართველო — საორიენტაციო',
      tier: 'taiwan_patent',
      tierLabelKa: 'პატენტი / ტაივანი',
      price: patent,
      currency,
      availability: 'Live მარაგი/ფასი არ არის შემოწმებული',
      rating: 0,
      reviewCount: 0,
      phone: '',
      address: 'ფასი წარმოადგენს AI-ის საორიენტაციო შეფასებას',
      isOfficialPartner: false,
    },
    {
      id: `estimate-used-${item.id}`,
      storeName: 'საბაზრო შეფასება — მეორადი',
      city: 'საქართველო — საორიენტაციო',
      tier: 'used_dismantled',
      tierLabelKa: 'მეორადი ორიგინალი',
      price: Math.round(orig * 0.65),
      currency,
      availability: 'Live მარაგი/ფასი არ არის შემოწმებული',
      rating: 0,
      reviewCount: 0,
      phone: '',
      address: 'ფასი წარმოადგენს AI-ის საორიენტაციო შეფასებას',
      isOfficialPartner: false,
    },
  ];
}

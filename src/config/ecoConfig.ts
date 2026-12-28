import type { Language } from '../i18n/LanguageContext';

export interface EcoActionOption {
  id: string;
  label: string;
  labelEn: string;
  shortLabel: string;
  shortLabelEn: string;
  savedKg: number; // ประมาณการลดการปล่อย CO2e (kg)
}

export interface TransportModeOption {
  id: string;
  label: string;
  labelEn: string;
  kgPerKm: number; // ค่าประมาณการปล่อย kg CO2e ต่อกิโลเมตร
}

export const ECO_ACTIONS: EcoActionOption[] = [
  {
    id: 'bring_cup',
    label: 'พกแก้ว / ขวดน้ำส่วนตัว',
    labelEn: 'Reusable cup / bottle',
    shortLabel: 'พกแก้วส่วนตัว',
    shortLabelEn: 'Reusable cup',
    savedKg: 0.15,
  },
  {
    id: 'no_plastic',
    label: 'งดถุง / งดหลอดพลาสติก',
    labelEn: 'No plastic bag / straw',
    shortLabel: 'งดพลาสติก',
    shortLabelEn: 'No plastic',
    savedKg: 0.1,
  },
  {
    id: 'walk_transit',
    label: 'เดิน / ปั่น / ขนส่งสาธารณะ',
    labelEn: 'Walk / bike / transit',
    shortLabel: 'เดินทางคาร์บอนต่ำ',
    shortLabelEn: 'Low-carbon transit',
    savedKg: 0.8,
  },
  {
    id: 'plant_based',
    label: 'มื้อ Plant-based / ลดเนื้อแดง',
    labelEn: 'Plant-based / less red meat',
    shortLabel: 'Plant-based',
    shortLabelEn: 'Plant-based',
    savedKg: 1.5,
  },
  {
    id: 'zero_waste',
    label: 'ทานหมดจาน / แยกขยะ',
    labelEn: 'Zero food waste / sorted',
    shortLabel: 'ลดขยะอาหาร',
    shortLabelEn: 'Zero waste',
    savedKg: 0.3,
  },
  {
    id: 'local_support',
    label: 'อุดหนุนร้านท้องถิ่น',
    labelEn: 'Supported local business',
    shortLabel: 'ร้านท้องถิ่น',
    shortLabelEn: 'Local business',
    savedKg: 0.25,
  },
];

export const TRANSPORT_MODES: TransportModeOption[] = [
  { id: 'walk_bike', label: 'เดิน / จักรยาน', labelEn: 'Walk / Bicycle', kgPerKm: 0 },
  { id: 'public_transit', label: 'รถไฟฟ้า / รถไฟ / รถเมล์', labelEn: 'Train / Bus / Metro', kgPerKm: 0.04 },
  { id: 'ev_car', label: 'รถยนต์ไฟฟ้า (EV)', labelEn: 'Electric Car (EV)', kgPerKm: 0.05 },
  { id: 'motorcycle', label: 'มอเตอร์ไซค์', labelEn: 'Motorcycle', kgPerKm: 0.09 },
  { id: 'car', label: 'รถยนต์ส่วนตัว', labelEn: 'Car', kgPerKm: 0.17 },
  { id: 'flight', label: 'เครื่องบิน', labelEn: 'Flight', kgPerKm: 0.25 },
];

export function getEcoActionById(id: string): EcoActionOption | undefined {
  return ECO_ACTIONS.find((a) => a.id === id);
}

export function getEcoActionLabel(id: string, short = false, lang: Language = 'th'): string {
  const found = getEcoActionById(id);
  if (!found) return id;
  if (lang === 'en') {
    return short ? found.shortLabelEn : found.labelEn;
  }
  return short ? found.shortLabel : found.label;
}

export function calculateEcoSavedKg(ecoActionIds?: string[]): number {
  if (!ecoActionIds || ecoActionIds.length === 0) return 0;
  const sum = ecoActionIds.reduce((acc, id) => {
    const found = getEcoActionById(id);
    return acc + (found ? found.savedKg : 0);
  }, 0);
  return Math.round(sum * 100) / 100;
}

export function parseEcoActionsString(raw?: string): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatCarbonKg(kg: number, lang: Language = 'th'): string {
  if (!kg || kg <= 0) return '0 kg CO₂e';
  const rounded = kg < 10 ? Math.round(kg * 10) / 10 : Math.round(kg);
  return `${rounded.toLocaleString(lang === 'en' ? 'en-US' : 'th-TH')} kg CO₂e`;
}

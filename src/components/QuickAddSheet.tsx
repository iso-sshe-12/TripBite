import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  Leaf,
  Loader2,
  MapPin,
  Trash2,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import {
  calculateEcoSavedKg,
  ECO_ACTIONS,
  formatCarbonKg,
  TRANSPORT_MODES,
} from '../config/ecoConfig';
import { useLanguage } from '../i18n/LanguageContext';
import type { LogCategory, LogEntry, Trip } from '../services/storage/types';
import { compressImageFile, type CompressedImageResult } from '../utils/imageCompressor';
import { generateId } from '../utils/formatters';

interface QuickAddSheetProps {
  isOpen: boolean;
  trips: Trip[];
  activeTripId: string;
  initialCategory?: LogCategory;
  isSaving: boolean;
  onClose: () => void;
  onCreateTripPrompt: () => void;
  onSave: (entry: LogEntry, compressedPhoto: CompressedImageResult | null) => Promise<void>;
}

const CATEGORIES: Array<{ id: LogCategory; labelTh: string; labelEn: string; icon: React.ReactNode }> = [
  { id: 'Food', labelTh: 'กิน', labelEn: 'Food', icon: <Utensils className="w-4 h-4" /> },
  { id: 'Travel', labelTh: 'เที่ยว', labelEn: 'Travel', icon: <MapPin className="w-4 h-4" /> },
  { id: 'Expense', labelTh: 'จ่าย', labelEn: 'Expense', icon: <Wallet className="w-4 h-4" /> },
  { id: 'Eco', labelTh: 'เบาโลก', labelEn: 'Eco', icon: <Leaf className="w-4 h-4" /> },
];

export const QuickAddSheet: React.FC<QuickAddSheetProps> = ({
  isOpen,
  trips,
  activeTripId,
  initialCategory = 'Food',
  isSaving,
  onClose,
  onCreateTripPrompt,
  onSave,
}) => {
  const { lang, isEN } = useLanguage();
  const [tripId, setTripId] = useState(activeTripId);
  const [category, setCategory] = useState<LogCategory>(initialCategory);
  const [title, setTitle] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [amount, setAmount] = useState('');
  const [gps, setGps] = useState('');
  const [note, setNote] = useState('');
  const [ecoActions, setEcoActions] = useState<string[]>([]);
  const [carbonKg, setCarbonKg] = useState('');
  const [showCarbonCalc, setShowCarbonCalc] = useState(false);
  const [transportId, setTransportId] = useState('car');
  const [distanceKm, setDistanceKm] = useState('');
  const [photo, setPhoto] = useState<CompressedImageResult | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTripId(activeTripId || trips[0]?.trip_id || '');
      setCategory(initialCategory);
      setTitle('');
      setCalories('');
      setProtein('');
      setAmount('');
      setGps('');
      setNote('');
      setEcoActions([]);
      setCarbonKg('');
      setShowCarbonCalc(initialCategory === 'Travel' || initialCategory === 'Eco');
      setTransportId('car');
      setDistanceKm('');
      setPhoto(null);
      setGpsFeedback(null);
      setFormError(null);
    }
  }, [isOpen, activeTripId, initialCategory, trips]);

  if (!isOpen) return null;

  const toggleEcoAction = (id: string) => {
    setEcoActions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDistanceOrTransportChange = (nextTransport: string, nextDistance: string) => {
    setTransportId(nextTransport);
    setDistanceKm(nextDistance);
    const km = Number(nextDistance);
    const modeObj = TRANSPORT_MODES.find((m) => m.id === nextTransport);
    if (!modeObj || !nextDistance.trim() || Number.isNaN(km) || km < 0) {
      return;
    }
    const calculated = Math.round(km * modeObj.kgPerKm * 100) / 100;
    setCarbonKg(String(calculated));
  };

  const handleFetchGPS = () => {
    if (!navigator.geolocation) {
      setGpsFeedback(
        isEN
          ? 'Geolocation is not supported on this device'
          : 'อุปกรณ์นี้ไม่รองรับการดึงพิกัด GPS'
      );
      return;
    }

    setIsLocating(true);
    setGpsFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(5);
        const lng = position.coords.longitude.toFixed(5);
        setGps(`${lat}, ${lng}`);
        const acc = Math.round(position.coords.accuracy);
        setGpsFeedback(
          isEN
            ? `Location found (~${acc}m accuracy)`
            : `ดึงพิกัดสำเร็จ (คลาดเคลื่อนประมาณ ${acc} ม.)`
        );
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsFeedback(
            isEN
              ? 'Please allow location permission in your browser'
              : 'กรุณาอนุญาตสิทธิ์เข้าถึงตำแหน่งในเบราว์เซอร์'
          );
        } else {
          setGpsFeedback(
            isEN
              ? 'Unable to get GPS right now — you can enter coordinates manually'
              : 'ไม่สามารถดึงพิกัดได้ในขณะนี้ สามารถพิมพ์พิกัดเองได้'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    setFormError(null);
    try {
      const compressed = await compressImageFile(file);
      setPhoto(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEN
          ? 'Could not process image'
          : 'ไม่สามารถประมวลผลรูปภาพได้'
      );
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(
        isEN
          ? 'Please enter a title such as dish name, place, or expense'
          : 'กรุณากรอกชื่อรายการ เช่น ชื่อเมนู สถานที่ หรือค่าใช้จ่าย'
      );
      return;
    }

    const entry: LogEntry = {
      log_id: generateId('log'),
      trip_id: tripId || trips[0]?.trip_id || 'general',
      timestamp: new Date().toISOString(),
      category,
      title: title.trim(),
      calories: Math.max(0, Number(calories) || 0),
      protein: Math.max(0, Number(protein) || 0),
      amount: Math.max(0, Number(amount) || 0),
      gps_lat_lng: gps.trim(),
      image_url: '',
      note: note.trim(),
      carbon_kg: Math.max(0, Number(carbonKg) || 0),
      eco_actions: ecoActions,
    };

    try {
      await onSave(entry, photo);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEN
          ? 'An error occurred while saving'
          : 'เกิดข้อผิดพลาดระหว่างบันทึก'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden">
        {/* Grab handle สำหรับมือถือ */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* ส่วนหัว */}
        <div className="px-5 sm:px-6 py-3.5 border-b border-[#F1F5F9] flex items-center justify-between gap-4">
          <div>
            <h2 id="quick-add-title" className="text-base font-bold text-[#0F172A]">
              {isEN ? 'Quick Log · Mindful Spend · Bite · Trip' : 'บันทึกด่วน · เบาใจ เบากาย เบาโลก'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isEN
                ? 'Combine travel, meals, expenses, and eco actions in one entry'
                : 'กรอกรวมเที่ยว กิน จ่าย และกิจกรรมรักษ์โลกได้ในรายการเดียว'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
            aria-label={isEN ? 'Close quick log' : 'ปิดหน้าต่างบันทึก'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* เนื้อหาฟอร์มเลื่อนได้ */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* เลือกหมวดหมู่หลัก (Interactive Segmented Control) */}
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-2">
              {isEN ? 'Primary Category' : 'หมวดหมู่หลัก'}
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#F1F5F9]">
              {CATEGORIES.map((item) => {
                const active = category === item.id;
                const activeClass =
                  item.id === 'Food'
                    ? 'bg-white text-[#EA632E] shadow-xs'
                    : item.id === 'Expense' || item.id === 'Eco'
                    ? 'bg-white text-[#059669] shadow-xs'
                    : 'bg-white text-[#0284C7] shadow-xs';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCategory(item.id);
                      if (item.id === 'Travel' || item.id === 'Eco') {
                        setShowCarbonCalc(true);
                      }
                    }}
                    className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      active ? activeClass : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {item.icon}
                    <span>{isEN ? item.labelEn : item.labelTh}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* เลือกทริป */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="log-trip-select" className="text-xs font-medium text-[#475569]">
                {isEN ? 'Trip' : 'ทริปที่สังกัด'}
              </label>
              <button
                type="button"
                onClick={onCreateTripPrompt}
                className="text-xs font-medium text-[#0284C7] hover:underline"
              >
                {isEN ? '+ New Trip' : '+ สร้างทริปใหม่'}
              </button>
            </div>
            {trips.length > 0 ? (
              <select
                id="log-trip-select"
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
              >
                {trips.map((t) => (
                  <option key={t.trip_id} value={t.trip_id}>
                    {t.trip_name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-[#64748B] py-2">
                {isEN
                  ? 'No trips yet (will be saved under General, or tap + New Trip above)'
                  : 'ยังไม่มีทริป (จะบันทึกไว้ในรายการทั่วไป หรือกดสร้างทริปใหม่ด้านบน)'}
              </p>
            )}
          </div>

          {/* ชื่อรายการ */}
          <div>
            <label htmlFor="log-title" className="block text-xs font-medium text-[#475569] mb-1.5">
              {isEN ? 'Title / Place / Meal *' : 'ชื่อรายการ / สถานที่ / เมนู *'}
            </label>
            <input
              id="log-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isEN
                  ? category === 'Food'
                    ? 'e.g. Khao Soi Chicken, Iced Matcha'
                    : category === 'Travel'
                    ? 'e.g. Mae Rim Viewpoint, Wat Umong'
                    : category === 'Eco'
                    ? 'e.g. Brought reusable cup, Cycled old town'
                    : 'e.g. Car rental, Hotel stay'
                  : category === 'Food'
                  ? 'เช่น ข้าวซอยไก่, มัทฉะลาเต้หวานน้อย'
                  : category === 'Travel'
                  ? 'เช่น จุดชมวิวแม่ริม, วัดอุโมงค์'
                  : category === 'Eco'
                  ? 'เช่น พกแก้วไปร้านกาแฟ, ปั่นจักรยานเที่ยวเมืองเก่า'
                  : 'เช่น ค่าเช่ารถ, ค่าที่พักคืนแรก'
              }
              className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-2 focus:outline-[#FF7A45]"
            />
          </div>

          {/* ค่าใช้จ่าย (#10B981) + แคลอรี่ (#FF7A45) + โปรตีน (#10B981) */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="log-amount" className="block text-xs font-medium text-[#059669] mb-1.5">
                {isEN ? 'Expense (฿)' : 'ค่าใช้จ่าย (฿)'}
              </label>
              <input
                id="log-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#10B981]"
              />
            </div>

            <div>
              <label htmlFor="log-calories" className="block text-xs font-medium text-[#EA632E] mb-1.5">
                {isEN ? 'Calories (kcal)' : 'แคลอรี่ (kcal)'}
              </label>
              <input
                id="log-calories"
                type="number"
                inputMode="numeric"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="0"
                className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#FF7A45]"
              />
            </div>

            <div>
              <label htmlFor="log-protein" className="block text-xs font-medium text-[#059669] mb-1.5">
                {isEN ? 'Protein (g)' : 'โปรตีน (กรัม)'}
              </label>
              <input
                id="log-protein"
                type="number"
                inputMode="numeric"
                min="0"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                placeholder="0"
                className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#10B981]"
              />
            </div>
          </div>

          {/* เบาโลก: กิจกรรมรักษ์โลก 1 แตะ + ตัวช่วยคำนวณคาร์บอนแบบไม่บังคับ */}
          <div className="rounded-2xl border border-[#D1FAE5] bg-[#F2FDF9] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Leaf className="w-4 h-4 text-[#10B981] shrink-0" />
                <span className="text-xs font-semibold text-[#059669]">
                  {isEN ? 'Mindful Trip · Eco Actions (1-tap)' : 'เบาโลก · กิจกรรมรักษ์โลก (แตะเลือกได้)'}
                </span>
              </div>
              {ecoActions.length > 0 && (
                <span className="text-[11px] font-mono font-semibold text-[#059669] tabular-nums">
                  {isEN
                    ? `Saves ~${formatCarbonKg(calculateEcoSavedKg(ecoActions), lang)}`
                    : `ลด ~${formatCarbonKg(calculateEcoSavedKg(ecoActions), lang)}`}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {ECO_ACTIONS.map((action) => {
                const selected = ecoActions.includes(action.id);
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => toggleEcoAction(action.id)}
                    aria-pressed={selected}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-left text-xs font-medium transition-colors flex items-center justify-between gap-1.5 ${
                      selected
                        ? 'border-[#10B981] bg-[#10B981] text-white'
                        : 'border-[#D1FAE5] bg-white text-[#334155] hover:border-[#10B981]/60'
                    }`}
                  >
                    <span className="truncate">
                      {isEN ? action.shortLabelEn : action.shortLabel}
                    </span>
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.6} />}
                  </button>
                );
              })}
            </div>

            {/* ตัวช่วยคำนวณคาร์บอนจากการเดินทาง (พับเก็บได้ ไม่บังคับกรอก) */}
            <div className="pt-1 border-t border-[#D1FAE5]">
              <button
                type="button"
                onClick={() => setShowCarbonCalc((v) => !v)}
                className="w-full py-1 flex items-center justify-between text-xs font-medium text-[#059669]"
              >
                <span>
                  {isEN ? 'Travel carbon estimator (optional)' : 'ประเมินคาร์บอนเดินทาง (ไม่บังคับ)'}
                  {Number(carbonKg) > 0 ? ` · ${formatCarbonKg(Number(carbonKg), lang)}` : ''}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showCarbonCalc ? 'rotate-180' : ''}`}
                />
              </button>

              {showCarbonCalc && (
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-1">
                    <label htmlFor="log-transport" className="block text-[11px] text-[#475569] mb-1">
                      {isEN ? 'Transport' : 'พาหนะ'}
                    </label>
                    <select
                      id="log-transport"
                      value={transportId}
                      onChange={(e) => handleDistanceOrTransportChange(e.target.value, distanceKm)}
                      className="w-full min-h-[42px] rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A] focus:outline-2 focus:outline-[#10B981]"
                    >
                      {TRANSPORT_MODES.map((m) => (
                        <option key={m.id} value={m.id}>
                          {isEN ? m.labelEn : m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="log-distance" className="block text-[11px] text-[#475569] mb-1">
                      {isEN ? 'Distance (km)' : 'ระยะทาง (กม.)'}
                    </label>
                    <input
                      id="log-distance"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={distanceKm}
                      onChange={(e) => handleDistanceOrTransportChange(transportId, e.target.value)}
                      placeholder={isEN ? 'e.g. 15' : 'เช่น 15'}
                      className="w-full min-h-[42px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#10B981]"
                    />
                  </div>

                  <div>
                    <label htmlFor="log-carbon" className="block text-[11px] text-[#475569] mb-1">
                      {isEN ? 'Carbon (kg CO₂e)' : 'คาร์บอน (kg CO₂e)'}
                    </label>
                    <input
                      id="log-carbon"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={carbonKg}
                      onChange={(e) => setCarbonKg(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[42px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#10B981]"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* พิกัด GPS (สีฟ้า #0EA5E9) */}
          <div>
            <label htmlFor="log-gps" className="block text-xs font-medium text-[#0284C7] mb-1.5">
              {isEN ? 'GPS Coordinates (Lat, Lng)' : 'พิกัด GPS (ละติจูด, ลองจิจูด)'}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="log-gps"
                type="text"
                value={gps}
                onChange={(e) => setGps(e.target.value)}
                placeholder="18.7883, 98.9853"
                className="flex-1 min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm font-mono tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-2 focus:outline-[#0EA5E9]"
              />
              <button
                type="button"
                onClick={handleFetchGPS}
                disabled={isLocating}
                className="min-h-[46px] px-3.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] text-[#0284C7] text-xs sm:text-sm font-semibold hover:bg-[#E0F2FE] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {isLocating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <MapPin className="w-4 h-4 text-[#0EA5E9]" />
                )}
                <span>{isEN ? 'Get GPS' : 'ดึงพิกัด GPS'}</span>
              </button>
            </div>
            {gpsFeedback && (
              <p className="mt-1.5 text-xs text-[#475569]">{gpsFeedback}</p>
            )}
          </div>

          {/* ถ่ายรูป / เลือกรูปภาพ พร้อมบีบอัดบนเครื่อง */}
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1.5">
              {isEN
                ? 'Photo (auto-compressed before uploading to Photos folder)'
                : 'รูปภาพประกอบ (บีบอัดอัตโนมัติก่อนอัปโหลดลงโฟลเดอร์ Photos)'}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {photo ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex items-center gap-3.5">
                <img
                  src={photo.dataUrl}
                  alt={isEN ? 'Compressed photo preview' : 'ตัวอย่างภาพที่บีบอัดแล้ว'}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E2E8F0]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-[#10B981]" />
                    {isEN ? 'Compressed & ready to upload' : 'บีบอัดพร้อมอัปโหลดแล้ว'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] font-mono tabular-nums">
                    {photo.originalSizeKB} KB → {photo.compressedSizeKB} KB ({photo.width}×{photo.height})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#E11D48] hover:bg-[#FFF1F2]"
                  aria-label={isEN ? 'Remove photo' : 'ลบรูปภาพ'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isCompressing}
                className="w-full min-h-[54px] rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0EA5E9] hover:bg-[#F0F9FF] transition-colors flex items-center justify-center gap-2 text-sm font-medium text-[#475569]"
              >
                {isCompressing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#0EA5E9]" />
                    <span>{isEN ? 'Compressing photo on device...' : 'กำลังบีบอัดรูปภาพบนเครื่อง...'}</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4 text-[#0EA5E9]" />
                    <span>{isEN ? 'Take Photo / Choose Image' : 'ถ่ายรูป / เลือกรูปภาพ'}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* บันทึกเพิ่มเติม */}
          <div>
            <label htmlFor="log-note" className="block text-xs font-medium text-[#475569] mb-1.5">
              {isEN ? 'Notes' : 'บันทึกเพิ่มเติม (Note)'}
            </label>
            <textarea
              id="log-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isEN
                  ? 'Taste, atmosphere, or extra details...'
                  : 'รสชาติ บรรยากาศ หรือรายละเอียดเพิ่มเติม...'
              }
              className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-2 focus:outline-[#FF7A45]"
            />
          </div>

          {formError && (
            <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-xs text-[#BE123C]">
              {formError}
            </div>
          )}

          {/* ปุ่มบันทึก (สีส้มหลัก #FF7A45) */}
          <div className="pt-2 pb-safe">
            <button
              type="submit"
              disabled={isSaving || isCompressing}
              className="w-full min-h-[48px] rounded-2xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm shadow-[#FF7A45]/25"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isSaving
                  ? isEN
                    ? 'Saving...'
                    : 'กำลังบันทึกข้อมูล...'
                  : isEN
                  ? 'Save Entry'
                  : 'บันทึกรายการ'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Camera,
  ChevronRight,
  CloudUpload,
  Compass,
  Image as ImageIcon,
  Leaf,
  MapPin,
  Plus,
  Utensils,
  Wallet,
} from 'lucide-react';
import { DEFAULT_COVER_IMAGE, getCoverImageClass } from '../config/coverPresets';
import { calculateEcoSavedKg, formatCarbonKg } from '../config/ecoConfig';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  LogCategory,
  LogEntry,
  NutritionGoals,
  StorageMode,
  Trip,
} from '../services/storage/types';
import {
  formatBaht,
  formatNumber,
  formatShortThaiDate,
  formatTimestampThai,
  getCategoryLabelTH,
  isSameLocalDay,
} from '../utils/formatters';
import { MediaImage } from './MediaImage';

interface HomeViewProps {
  trips: Trip[];
  activeTrip: Trip | null;
  logs: LogEntry[];
  goals: NutritionGoals;
  mode: StorageMode;
  pendingCount: number;
  isOnline: boolean;
  accessToken: string | null;
  onSelectTrip: (tripId: string) => void;
  onOpenNewTrip: () => void;
  onOpenEditTrip: (trip: Trip) => void;
  onOpenCoverPicker: (trip: Trip) => void;
  onOpenQuickAdd: (defaultCategory?: LogCategory) => void;
  onSelectLog: (log: LogEntry) => void;
  onGoToTimeline: () => void;
  onRequestSync: () => void;
}

const MiniRing: React.FC<{ percent: number; color: string }> = ({ percent, color }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <svg className="w-11 h-11 -rotate-90 shrink-0" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" stroke="#F1F5F9" strokeWidth="4" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
      />
    </svg>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({
  trips,
  activeTrip,
  logs,
  goals,
  pendingCount,
  isOnline,
  accessToken,
  onSelectTrip,
  onOpenNewTrip,
  onOpenEditTrip,
  onOpenCoverPicker,
  onOpenQuickAdd,
  onSelectLog,
  onGoToTimeline,
  onRequestSync,
}) => {
  const { lang, isEN } = useLanguage();

  const activeTripLogs = activeTrip
    ? logs.filter((l) => l.trip_id === activeTrip.trip_id)
    : logs;

  // สรุปยอดวันนี้ (เบาใจ · เบากาย · เบาโลก)
  const todayLogs = logs.filter((l) => isSameLocalDay(l.timestamp));
  const todaySpend = todayLogs.reduce((sum, l) => sum + (l.amount || 0), 0);
  const todayCalories = todayLogs.reduce((sum, l) => sum + (l.calories || 0), 0);
  const todayProtein = todayLogs.reduce((sum, l) => sum + (l.protein || 0), 0);
  const todayEcoCount = todayLogs.reduce(
    (sum, l) => sum + (l.eco_actions?.length || 0),
    0
  );
  const todayEcoSavedKg =
    Math.round(
      todayLogs.reduce((sum, l) => sum + calculateEcoSavedKg(l.eco_actions), 0) * 100
    ) / 100;
  const todayCarbonKg =
    Math.round(
      todayLogs.reduce((sum, l) => sum + (l.carbon_kg || 0), 0) * 100
    ) / 100;

  // สรุปงบทริปปัจจุบัน
  const tripSpent = activeTripLogs.reduce((sum, l) => sum + (l.amount || 0), 0);
  const tripBudget = activeTrip?.budget || 0;
  const budgetPct = tripBudget > 0 ? Math.round((tripSpent / tripBudget) * 100) : 0;
  const remainingBudget = tripBudget - tripSpent;

  const calPct = goals.dailyCalories > 0 ? Math.round((todayCalories / goals.dailyCalories) * 100) : 0;
  const proteinPct = goals.dailyProtein > 0 ? Math.round((todayProtein / goals.dailyProtein) * 100) : 0;

  const recentLogs = activeTripLogs.slice(0, 4);

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* แถวบน: การ์ดทริปปัจจุบัน (Smart Default) + สรุปวันนี้ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* คอลัมน์ซ้าย: ทริปปัจจุบัน */}
        <section className="lg:col-span-7 flex flex-col">
          {activeTrip ? (
            <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white flex-1 flex flex-col justify-between">
              {/* ส่วนหัวภาพทริปแบบกระชับ */}
              <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-[#0F172A]">
                <MediaImage
                  src={activeTrip.cover_image || DEFAULT_COVER_IMAGE}
                  alt={activeTrip.trip_name}
                  accessToken={accessToken}
                  className={`w-full h-full transition-all duration-300 ${getCoverImageClass(
                    activeTrip.cover_image || DEFAULT_COVER_IMAGE
                  )}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/85 via-[#0F172A]/30 to-[#0F172A]/10" />
                <button
                  type="button"
                  onClick={() => onOpenCoverPicker(activeTrip)}
                  className="absolute top-3.5 right-3.5 z-10 min-h-[36px] px-3 rounded-xl bg-[#0F172A]/55 hover:bg-[#0F172A]/75 backdrop-blur-md border border-white/15 text-xs font-medium text-white transition-colors inline-flex items-center gap-1.5"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#FFA37A]" />
                  <span>{isEN ? 'Change cover' : 'เปลี่ยนปก'}</span>
                </button>
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-medium text-white/85">
                      {isEN ? 'Current trip' : 'ทริปปัจจุบัน'} · {formatShortThaiDate(activeTrip.start_date, lang)} – {formatShortThaiDate(activeTrip.end_date, lang)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenEditTrip(activeTrip)}
                      className="text-xs font-medium text-white/95 underline underline-offset-4 hover:text-white min-h-[32px] px-1 whitespace-nowrap"
                    >
                      {isEN ? 'Edit budget' : 'แก้ไขงบ'}
                    </button>
                  </div>
                  <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight leading-snug">
                    {activeTrip.trip_name}
                  </h1>
                </div>
              </div>

              {/* แถบเลือกทริป + ความคืบหน้างบทริป */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <label htmlFor="active-trip-select" className="sr-only">
                      {isEN ? 'Switch trip' : 'สลับทริป'}
                    </label>
                    <select
                      id="active-trip-select"
                      value={activeTrip.trip_id}
                      onChange={(e) => onSelectTrip(e.target.value)}
                      className="min-h-[44px] w-full sm:w-auto max-w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
                    >
                      {trips.map((t) => (
                        <option key={t.trip_id} value={t.trip_id}>
                          {t.trip_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenNewTrip}
                    className="min-h-[44px] px-3.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] text-sm font-medium text-[#0284C7] hover:bg-[#E0F2FE] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isEN ? 'New trip' : 'ทริปใหม่'}</span>
                  </button>
                </div>

                {/* แถบงบทริป */}
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="text-[#475569]">
                      {isEN ? 'Trip spending so far' : 'ใช้จ่ายสะสมในทริป'}
                    </span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatBaht(tripSpent, lang)}
                      <span className="text-[#64748B] font-normal">
                        {' '}
                        / {formatBaht(tripBudget, lang)}
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-transform duration-300 origin-left ${
                        budgetPct > 100
                          ? 'bg-[#E11D48]'
                          : budgetPct >= 80
                          ? 'bg-[#FF7A45]'
                          : 'bg-[#10B981]'
                      }`}
                      style={{ width: `${Math.min(100, budgetPct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span className={remainingBudget < 0 ? 'text-[#E11D48] font-medium' : 'text-[#059669] font-medium'}>
                      {remainingBudget >= 0
                        ? isEN
                          ? `${formatBaht(remainingBudget, lang)} remaining`
                          : `คงเหลือ ${formatBaht(remainingBudget, lang)}`
                        : isEN
                        ? `Over budget by ${formatBaht(Math.abs(remainingBudget), lang)}`
                        : `เกินงบ ${formatBaht(Math.abs(remainingBudget), lang)}`}
                    </span>
                    <span className="font-mono tabular-nums">
                      {isEN
                        ? `${budgetPct}% of budget · ${activeTripLogs.length} entries`
                        : `${budgetPct}% ของงบ · ${activeTripLogs.length} รายการ`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#E2E8F0] bg-white p-7 sm:p-8 flex-1 flex flex-col justify-center items-start">
              <Compass className="w-8 h-8 text-[#0EA5E9]" />
              <h1 className="mt-4 text-xl sm:text-2xl font-bold text-[#0F172A]">
                {isEN ? 'Start your first trip' : 'เริ่มต้นทริปแรกของคุณ'}
              </h1>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed max-w-md">
                {isEN
                  ? 'Your workspace is clean and ready. Create your first trip to log expenses, meals, calories, protein, GPS check-ins, and eco habits.'
                  : 'พื้นที่บันทึกของคุณพร้อมใช้งานแล้ว สร้างทริปแรกเพื่อเริ่มจดค่าใช้จ่าย มื้ออาหาร แคลอรี่ โปรตีน พิกัด GPS และกิจกรรมเบาโลกได้เลย'}
              </p>
              <button
                type="button"
                onClick={onOpenNewTrip}
                className="mt-6 min-h-[48px] px-5 rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{isEN ? 'Create first trip' : 'สร้างทริปแรก'}</span>
              </button>
            </div>
          )}
        </section>

        {/* คอลัมน์ขวา: สรุปยอดวันนี้ (เบาใจ · เบากาย · เบาโลก) */}
        <section className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-base font-semibold text-[#0F172A]">
              {isEN ? 'Today · Spend · Bite · Trip' : 'วันนี้ · เบาใจ เบากาย เบาโลก'}
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">
              {isEN ? `${todayLogs.length} entries` : `${todayLogs.length} รายการ`}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 flex-1">
            {/* เบาใจ: ค่าใช้จ่ายวันนี้ (#10B981) */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  {isEN ? 'Mindful Spend · Today’s expenses' : 'เบาใจ · ค่าใช้จ่ายรวมวันนี้'}
                </p>
                <p className="mt-1 text-2xl sm:text-3xl font-bold font-mono text-[#0F172A] tabular-nums">
                  {formatBaht(todaySpend, lang)}
                </p>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
            </div>

            {/* เบากาย: แคลอรี่ (#FF7A45) + โปรตีน (#10B981) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isEN ? 'Mindful Bite · Calories' : 'เบากาย · แคลอรี่'}
                  </p>
                  <p className="mt-1 text-xl font-bold font-mono text-[#0F172A] tabular-nums">
                    {formatNumber(todayCalories, lang)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] font-mono tabular-nums">
                    {isEN
                      ? `Goal ${formatNumber(goals.dailyCalories, lang)} kcal`
                      : `เป้า ${formatNumber(goals.dailyCalories, lang)} kcal`}
                  </p>
                </div>
                <MiniRing percent={calPct} color="#FF7A45" />
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#64748B]">
                    {isEN ? 'Mindful Bite · Protein' : 'เบากาย · โปรตีน'}
                  </p>
                  <p className="mt-1 text-xl font-bold font-mono text-[#0F172A] tabular-nums">
                    {formatNumber(todayProtein, lang)}g
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] font-mono tabular-nums">
                    {isEN
                      ? `Goal ${formatNumber(goals.dailyProtein, lang)}g`
                      : `เป้า ${formatNumber(goals.dailyProtein, lang)}g`}
                  </p>
                </div>
                <MiniRing percent={proteinPct} color="#10B981" />
              </div>
            </div>

            {/* เบาโลก: กิจกรรมรักษ์โลก + คาร์บอนวันนี้ (#10B981) */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#64748B]">
                  {isEN ? 'Mindful Trip · Eco today' : 'เบาโลก · เที่ยวรักษ์โลกวันนี้'}
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <p className="text-xl font-bold font-mono text-[#059669] tabular-nums">
                    {isEN ? `${todayEcoCount} actions` : `${todayEcoCount} กิจกรรม`}
                  </p>
                  {todayEcoSavedKg > 0 && (
                    <span className="text-xs font-mono text-[#059669] tabular-nums">
                      {isEN
                        ? `~${formatCarbonKg(todayEcoSavedKg, lang)} saved`
                        : `ช่วยลด ~${formatCarbonKg(todayEcoSavedKg, lang)}`}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-[#64748B] font-mono tabular-nums">
                  {todayCarbonKg > 0
                    ? isEN
                      ? `Logged travel carbon ${formatCarbonKg(todayCarbonKg, lang)}`
                      : `คาร์บอนเดินทางที่จด ${formatCarbonKg(todayCarbonKg, lang)}`
                    : isEN
                    ? 'Tap to log an eco habit in 1 second'
                    : 'แตะบันทึกกิจกรรมเบาโลกง่ายๆ ใน 1 วินาที'}
                </p>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-[#ECFDF5] text-[#10B981] flex items-center justify-center shrink-0">
                <Leaf className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* ปุ่มลัดบันทึกด่วน 4 หมวด (หรือซิงก์เมื่อมีรายการค้าง) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenQuickAdd('Food')}
              className="min-h-[48px] px-3.5 rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#FF7A45]/45 hover:bg-[#FFF8F5] transition-colors flex items-center gap-2.5 text-left"
            >
              <Utensils className="w-4 h-4 text-[#FF7A45] shrink-0" />
              <span className="text-sm font-medium text-[#0F172A] whitespace-nowrap truncate">
                {isEN ? 'Log meal' : 'บันทึกมื้ออาหาร'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('Expense')}
              className="min-h-[48px] px-3.5 rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#10B981]/45 hover:bg-[#F2FDF9] transition-colors flex items-center gap-2.5 text-left"
            >
              <Wallet className="w-4 h-4 text-[#10B981] shrink-0" />
              <span className="text-sm font-medium text-[#0F172A] whitespace-nowrap truncate">
                {isEN ? 'Log expense' : 'จดค่าใช้จ่าย'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('Travel')}
              className="min-h-[48px] px-3.5 rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#0EA5E9]/45 hover:bg-[#F0F9FF] transition-colors flex items-center gap-2.5 text-left"
            >
              <Camera className="w-4 h-4 text-[#0EA5E9] shrink-0" />
              <span className="text-sm font-medium text-[#0F172A] whitespace-nowrap truncate">
                {isEN ? 'Check-in & photo' : 'เช็คอิน & ถ่ายรูป'}
              </span>
            </button>
            {pendingCount > 0 ? (
              <button
                type="button"
                onClick={onRequestSync}
                className="min-h-[48px] px-3.5 rounded-2xl border border-[#FF7A45] bg-[#FF7A45] text-white hover:bg-[#EA632E] transition-colors flex items-center gap-2.5 text-left"
              >
                <CloudUpload className="w-4 h-4 text-white shrink-0" />
                <span className="text-sm font-medium whitespace-nowrap truncate">
                  {isOnline
                    ? isEN
                      ? `Sync Drive (${pendingCount})`
                      : `ซิงก์ Drive (${pendingCount})`
                    : isEN
                    ? `Offline (${pendingCount})`
                    : `รอเน็ต (${pendingCount})`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenQuickAdd('Eco')}
                className="min-h-[48px] px-3.5 rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#10B981]/45 hover:bg-[#F2FDF9] transition-colors flex items-center gap-2.5 text-left"
              >
                <Leaf className="w-4 h-4 text-[#10B981] shrink-0" />
                <span className="text-sm font-medium text-[#0F172A] whitespace-nowrap truncate">
                  {isEN ? 'Log eco habit' : 'บันทึกเบาโลก'}
                </span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* รายการบันทึกล่าสุด */}
      <section className="rounded-3xl border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-[#F1F5F9]">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {isEN ? 'Recent entries' : 'บันทึกล่าสุด'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {activeTrip ? activeTrip.trip_name : isEN ? 'All entries' : 'รายการทั้งหมด'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToTimeline}
            className="min-h-[44px] px-2 text-sm font-semibold text-[#EA632E] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{isEN ? 'View full timeline' : 'ดูไทม์ไลน์ทั้งหมด'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#475569]">
              {isEN ? 'No entries in this trip yet' : 'ยังไม่มีรายการบันทึกในทริปนี้'}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {isEN
                ? 'Tap the + button below to add your first check-in, meal, expense, or eco habit'
                : 'กดปุ่ม + ด้านล่างเพื่อเพิ่มจุดเช็คอิน มื้ออาหาร หรือค่าใช้จ่ายแรก'}
            </p>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('Food')}
              className="mt-4 min-h-[44px] px-4 rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{isEN ? 'Add first entry' : 'เพิ่มรายการแรก'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {recentLogs.map((log) => (
              <button
                key={log.log_id}
                type="button"
                onClick={() => onSelectLog(log)}
                className="w-full px-5 sm:px-6 py-4 flex items-center gap-4 text-left hover:bg-[#F8FAFC] transition-colors min-h-[72px]"
              >
                {log.image_url || log.localImageDataUrl ? (
                  <MediaImage
                    src={log.image_url}
                    localFallback={log.localImageDataUrl}
                    alt={log.title}
                    accessToken={accessToken}
                    className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-[#E2E8F0]"
                  />
                ) : (
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                      log.category === 'Food'
                        ? 'bg-[#FFF3EE] text-[#FF7A45]'
                        : log.category === 'Expense' || log.category === 'Eco'
                        ? 'bg-[#ECFDF5] text-[#10B981]'
                        : 'bg-[#F0F9FF] text-[#0EA5E9]'
                    }`}
                  >
                    {log.category === 'Food' ? (
                      <Utensils className="w-5 h-5" />
                    ) : log.category === 'Expense' ? (
                      <Wallet className="w-5 h-5" />
                    ) : log.category === 'Eco' ? (
                      <Leaf className="w-5 h-5" />
                    ) : (
                      <MapPin className="w-5 h-5" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">
                    {log.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                    <span
                      className={
                        log.category === 'Food'
                          ? 'text-[#EA632E] font-medium'
                          : log.category === 'Expense' || log.category === 'Eco'
                          ? 'text-[#059669] font-medium'
                          : 'text-[#0284C7] font-medium'
                      }
                    >
                      {getCategoryLabelTH(log.category, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTimestampThai(log.timestamp, lang)}</span>
                    {log.calories > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#EA632E]">
                          {formatNumber(log.calories, lang)} kcal
                        </span>
                      </>
                    )}
                    {log.protein > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#059669]">
                          {isEN
                            ? `Protein ${formatNumber(log.protein, lang)}g`
                            : `โปรตีน ${formatNumber(log.protein, lang)}g`}
                        </span>
                      </>
                    )}
                    {log.eco_actions && log.eco_actions.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#059669] font-medium">
                          {isEN
                            ? `Eco (${log.eco_actions.length})`
                            : `เบาโลก ${log.eco_actions.length} อย่าง`}
                        </span>
                      </>
                    )}
                    {log.pendingSync && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C2410C] font-medium">
                          {isEN ? 'Pending sync' : 'รอซิงก์ Drive'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {log.amount > 0 ? (
                    <p className="text-sm font-semibold font-mono text-[#0F172A] tabular-nums">
                      {formatBaht(log.amount, lang)}
                    </p>
                  ) : (
                    <p className="text-xs text-[#94A3B8]">—</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Leaf, MapPin, Search, Utensils, Wallet } from 'lucide-react';
import { formatCarbonKg, getEcoActionLabel } from '../config/ecoConfig';
import { useLanguage } from '../i18n/LanguageContext';
import type { LogCategory, LogEntry, Trip } from '../services/storage/types';
import {
  formatBaht,
  formatNumber,
  formatTimestampThai,
  getCategoryLabelTH,
} from '../utils/formatters';
import { MediaImage } from './MediaImage';

interface TimelineViewProps {
  trips: Trip[];
  logs: LogEntry[];
  activeTripId: string;
  accessToken: string | null;
  onSelectLog: (log: LogEntry) => void;
  onOpenQuickAdd: () => void;
}

type FilterCategory = 'ALL' | LogCategory;

export const TimelineView: React.FC<TimelineViewProps> = ({
  trips,
  logs,
  activeTripId,
  accessToken,
  onSelectLog,
  onOpenQuickAdd,
}) => {
  const { lang, isEN } = useLanguage();
  const [selectedTripFilter, setSelectedTripFilter] = useState<string>(activeTripId || 'ALL');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const tripNameMap = useMemo(
    () => new Map(trips.map((t) => [t.trip_id, t.trip_name])),
    [trips]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (selectedTripFilter !== 'ALL' && log.trip_id !== selectedTripFilter) {
        return false;
      }
      if (selectedCategory === 'Eco') {
        const hasEco =
          log.category === 'Eco' ||
          (log.eco_actions && log.eco_actions.length > 0) ||
          (log.carbon_kg && log.carbon_kg > 0);
        if (!hasEco) return false;
      } else if (selectedCategory !== 'ALL' && log.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const ecoLabels = (log.eco_actions || [])
          .map((id) => `${getEcoActionLabel(id, false, 'th')} ${getEcoActionLabel(id, false, 'en')}`)
          .join(' ');
        const hay = `${log.title} ${log.note} ${log.gps_lat_lng} ${ecoLabels}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, selectedTripFilter, selectedCategory, searchQuery]);

  const totalAmount = useMemo(
    () => filteredLogs.reduce((s, l) => s + (l.amount || 0), 0),
    [filteredLogs]
  );
  const totalCalories = useMemo(
    () => filteredLogs.reduce((s, l) => s + (l.calories || 0), 0),
    [filteredLogs]
  );
  const totalEcoActions = useMemo(
    () => filteredLogs.reduce((s, l) => s + (l.eco_actions?.length || 0), 0),
    [filteredLogs]
  );

  const categoryTabs = [
    { id: 'ALL' as const, label: isEN ? 'All' : 'ทั้งหมด' },
    { id: 'Travel' as const, label: isEN ? 'Travel' : 'เที่ยว' },
    { id: 'Food' as const, label: isEN ? 'Food' : 'กิน' },
    { id: 'Expense' as const, label: isEN ? 'Expense' : 'จ่าย' },
    { id: 'Eco' as const, label: isEN ? 'Eco' : 'เบาโลก' },
  ];

  return (
    <div className="space-y-5">
      {/* ส่วนหัว + แถบกรองข้อมูล */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#0F172A]">
              {isEN ? 'All Timeline Entries' : 'ไทม์ไลน์บันทึกทั้งหมด'}
            </h1>
            <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
              {isEN ? `Showing ${filteredLogs.length} entries · Total ` : `แสดง ${filteredLogs.length} รายการ · รวม `}
              <span className="text-[#059669] font-medium">{formatBaht(totalAmount, lang)}</span> ·{' '}
              <span className="text-[#EA632E] font-medium">
                {formatNumber(totalCalories, lang)} kcal
              </span>
              {totalEcoActions > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="text-[#059669] font-medium">
                    {isEN ? `${totalEcoActions} eco actions` : `เบาโลก ${totalEcoActions} กิจกรรม`}
                  </span>
                </>
              )}
            </p>
          </div>

          {/* ตัวกรองทริป */}
          <select
            aria-label={isEN ? 'Filter by trip' : 'กรองตามทริป'}
            value={selectedTripFilter}
            onChange={(e) => setSelectedTripFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
          >
            <option value="ALL">
              {isEN ? `All Trips (${trips.length})` : `ทุกทริป (${trips.length})`}
            </option>
            {trips.map((t) => (
              <option key={t.trip_id} value={t.trip_id}>
                {t.trip_name}
              </option>
            ))}
          </select>
        </div>

        {/* ค้นหา + แท็บกรองหมวดหมู่ */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEN ? 'Search dishes, places, or notes...' : 'ค้นหาชื่อเมนู สถานที่ หรือโน้ต...'
              }
              className="w-full min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-2 focus:outline-[#FF7A45]"
            />
          </div>

          <div
            className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#F1F5F9] shrink-0"
            role="tablist"
            aria-label={isEN ? 'Filter by category' : 'กรองหมวดหมู่'}
          >
            {categoryTabs.map((tab) => {
              const active = selectedCategory === tab.id;
              const activeTone =
                tab.id === 'Food'
                  ? 'text-[#EA632E]'
                  : tab.id === 'Expense' || tab.id === 'Eco'
                  ? 'text-[#059669]'
                  : tab.id === 'Travel'
                  ? 'text-[#0284C7]'
                  : 'text-[#0F172A]';
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`min-h-[38px] px-2 sm:px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? `bg-white shadow-xs ${activeTone}`
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* รายการไทม์ไลน์ */}
      {filteredLogs.length === 0 ? (
        <div className="rounded-3xl border border-[#E2E8F0] bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-[#475569]">
            {isEN ? 'No matching entries found' : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {isEN
              ? 'Try another category or add a new entry to your timeline'
              : 'ลองเปลี่ยนหมวดหมู่หรือเพิ่มบันทึกใหม่ลงในไทม์ไลน์ของคุณ'}
          </p>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="mt-5 min-h-[44px] px-5 rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors"
          >
            {isEN ? 'Add New Entry' : 'เพิ่มบันทึกใหม่'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLogs.map((log) => (
            <button
              key={log.log_id}
              type="button"
              onClick={() => onSelectLog(log)}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-4 flex items-start gap-4 text-left hover:border-[#CBD5E1] transition-colors"
            >
              {log.image_url || log.localImageDataUrl ? (
                <MediaImage
                  src={log.image_url}
                  localFallback={log.localImageDataUrl}
                  alt={log.title}
                  accessToken={accessToken}
                  className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[#F1F5F9]"
                />
              ) : (
                <div
                  className={`w-20 h-20 rounded-xl flex items-center justify-center shrink-0 ${
                    log.category === 'Food'
                      ? 'bg-[#FFF3EE] text-[#FF7A45]'
                      : log.category === 'Expense' || log.category === 'Eco'
                      ? 'bg-[#ECFDF5] text-[#10B981]'
                      : 'bg-[#F0F9FF] text-[#0EA5E9]'
                  }`}
                >
                  {log.category === 'Food' ? (
                    <Utensils className="w-6 h-6" />
                  ) : log.category === 'Expense' ? (
                    <Wallet className="w-6 h-6" />
                  ) : log.category === 'Eco' ? (
                    <Leaf className="w-6 h-6" />
                  ) : (
                    <MapPin className="w-6 h-6" />
                  )}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#0F172A] leading-snug line-clamp-2">
                    {log.title}
                  </h2>
                  {log.amount > 0 && (
                    <span className="text-sm font-bold font-mono text-[#059669] tabular-nums shrink-0">
                      {formatBaht(log.amount, lang)}
                    </span>
                  )}
                </div>

                {/* Metadata แบบ unboxed ไม่มี pill */}
                <p className="mt-1 text-xs text-[#64748B] truncate">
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
                  </span>{' '}
                  · {formatTimestampThai(log.timestamp, lang)}
                  {selectedTripFilter === 'ALL' && tripNameMap.get(log.trip_id)
                    ? ` · ${tripNameMap.get(log.trip_id)}`
                    : ''}
                </p>

                {/* แคลอรี่ (#FF7A45) โปรตีน (#10B981) พิกัด (#0EA5E9) คาร์บอน (#059669) */}
                {(log.calories > 0 ||
                  log.protein > 0 ||
                  log.gps_lat_lng ||
                  (log.carbon_kg ?? 0) > 0) && (
                  <p className="mt-2 text-xs font-mono tabular-nums text-[#475569] flex flex-wrap items-center gap-x-2 gap-y-1">
                    {log.calories > 0 && (
                      <span className="text-[#EA632E]">
                        {formatNumber(log.calories, lang)} kcal
                      </span>
                    )}
                    {log.protein > 0 && (
                      <span className="text-[#059669]">
                        {isEN
                          ? `Protein ${formatNumber(log.protein, lang)}g`
                          : `โปรตีน ${formatNumber(log.protein, lang)}g`}
                      </span>
                    )}
                    {(log.carbon_kg ?? 0) > 0 && (
                      <span className="text-[#059669]">
                        {formatCarbonKg(log.carbon_kg || 0, lang)}
                      </span>
                    )}
                    {log.gps_lat_lng && (
                      <span className="text-[#0284C7] truncate max-w-[160px]">
                        GPS {log.gps_lat_lng}
                      </span>
                    )}
                  </p>
                )}

                {log.eco_actions && log.eco_actions.length > 0 && (
                  <p className="mt-1.5 text-xs text-[#059669] font-medium truncate">
                    {isEN ? 'Eco: ' : 'เบาโลก: '}
                    {log.eco_actions.map((id) => getEcoActionLabel(id, true, lang)).join(' · ')}
                  </p>
                )}

                {log.note && (
                  <p className="mt-1.5 text-xs text-[#64748B] line-clamp-1">{log.note}</p>
                )}

                {log.pendingSync && (
                  <p className="mt-1.5 text-[11px] font-semibold text-[#C2410C]">
                    {isEN
                      ? 'Saved locally · Waiting to sync to Google Drive'
                      : 'บันทึกในเครื่อง · รอซิงก์ขึ้น Google Drive'}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { ExternalLink, Leaf, MapPin, Trash2, X } from 'lucide-react';
import {
  calculateEcoSavedKg,
  formatCarbonKg,
  getEcoActionLabel,
} from '../config/ecoConfig';
import { useLanguage } from '../i18n/LanguageContext';
import type { LogEntry, Trip } from '../services/storage/types';
import {
  formatBaht,
  formatNumber,
  formatTimestampThai,
  getCategoryLabelTH,
} from '../utils/formatters';
import { MediaImage } from './MediaImage';

interface LogDetailSheetProps {
  log: LogEntry | null;
  trips: Trip[];
  accessToken: string | null;
  onClose: () => void;
  onRequestDelete: (log: LogEntry) => void;
}

export const LogDetailSheet: React.FC<LogDetailSheetProps> = ({
  log,
  trips,
  accessToken,
  onClose,
  onRequestDelete,
}) => {
  const { lang, isEN } = useLanguage();

  if (!log) return null;

  const tripName =
    trips.find((t) => t.trip_id === log.trip_id)?.trip_name ||
    (isEN ? 'General' : 'รายการทั่วไป');
  const mapsUrl = log.gps_lat_lng
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(log.gps_lat_lng)}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-detail-title"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#64748B] truncate">
              {getCategoryLabelTH(log.category, lang)} · {tripName}
            </p>
            <h2
              id="log-detail-title"
              className="text-base font-bold text-[#0F172A] truncate mt-0.5"
            >
              {log.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
            aria-label={isEN ? 'Close' : 'ปิด'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {(log.image_url || log.localImageDataUrl) && (
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] aspect-4/3 bg-[#F1F5F9]">
              <MediaImage
                src={log.image_url}
                localFallback={log.localImageDataUrl}
                alt={log.title}
                accessToken={accessToken}
                className="w-full h-full object-cover"
                fallbackLabel={isEN ? 'Entry photo' : 'รูปภาพประกอบรายการ'}
              />
            </div>
          )}

          {/* ตัวเลขสรุป 3 ช่อง */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] text-[#64748B]">{isEN ? 'Expense' : 'ค่าใช้จ่าย'}</p>
              <p className="mt-1 text-base font-bold font-mono text-[#059669] tabular-nums">
                {log.amount > 0 ? formatBaht(log.amount, lang) : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] text-[#64748B]">{isEN ? 'Calories' : 'แคลอรี่'}</p>
              <p className="mt-1 text-base font-bold font-mono text-[#EA632E] tabular-nums">
                {log.calories > 0 ? `${formatNumber(log.calories, lang)} kcal` : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5">
              <p className="text-[11px] text-[#64748B]">{isEN ? 'Protein' : 'โปรตีน'}</p>
              <p className="mt-1 text-base font-bold font-mono text-[#059669] tabular-nums">
                {log.protein > 0 ? `${formatNumber(log.protein, lang)} g` : '—'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-sm text-[#475569]">
            {((log.eco_actions && log.eco_actions.length > 0) || (log.carbon_kg ?? 0) > 0) && (
              <div className="rounded-2xl bg-[#F2FDF9] border border-[#D1FAE5] px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                    <Leaf className="w-4 h-4 text-[#10B981]" />
                    <span>{isEN ? 'Mindful Trip · Eco Log' : 'เบาโลก · บันทึกรักษ์โลก'}</span>
                  </span>
                  {log.eco_actions && log.eco_actions.length > 0 && (
                    <span className="text-xs font-mono font-semibold text-[#059669] tabular-nums">
                      {isEN
                        ? `Saves ~${formatCarbonKg(calculateEcoSavedKg(log.eco_actions), lang)}`
                        : `ช่วยลด ~${formatCarbonKg(calculateEcoSavedKg(log.eco_actions), lang)}`}
                    </span>
                  )}
                </div>
                {log.eco_actions && log.eco_actions.length > 0 && (
                  <p className="text-xs text-[#0F172A] leading-relaxed">
                    {log.eco_actions.map((id) => getEcoActionLabel(id, false, lang)).join(' · ')}
                  </p>
                )}
                {(log.carbon_kg ?? 0) > 0 && (
                  <p className="text-xs font-mono text-[#475569] tabular-nums">
                    {isEN ? 'Travel emissions: ' : 'คาร์บอนจากการเดินทาง: '}
                    {formatCarbonKg(log.carbon_kg || 0, lang)}
                  </p>
                )}
              </div>
            )}

            <p className="text-xs text-[#64748B]">
              {isEN ? 'Logged at: ' : 'เวลาบันทึก: '}
              <span className="text-[#0F172A] font-medium">
                {formatTimestampThai(log.timestamp, lang)}
              </span>
            </p>

            {log.gps_lat_lng && (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] px-3.5 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-mono text-[#0369A1] truncate">
                  <MapPin className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                  {log.gps_lat_lng}
                </span>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <span>{isEN ? 'Open Map' : 'เปิดแผนที่'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {log.note && (
              <div className="pt-1">
                <p className="text-xs text-[#64748B] mb-1">{isEN ? 'Notes' : 'บันทึกเพิ่มเติม'}</p>
                <p className="text-sm text-[#0F172A] leading-relaxed whitespace-pre-wrap">
                  {log.note}
                </p>
              </div>
            )}

            {log.pendingSync && (
              <p className="text-xs font-medium text-[#C2410C]">
                {isEN
                  ? 'This entry is saved locally and waiting to sync to Google Drive.'
                  : 'รายการนี้บันทึกพักไว้ในเครื่องและรอการซิงก์ขึ้น Google Drive'}
              </p>
            )}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#F1F5F9] flex items-center justify-between gap-3 pb-safe">
          <button
            type="button"
            onClick={() => onRequestDelete(log)}
            className="min-h-[44px] px-4 rounded-xl border border-[#FECDD3] text-sm font-medium text-[#E11D48] hover:bg-[#FFF1F2] inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isEN ? 'Delete' : 'ลบรายการ'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B]"
          >
            {isEN ? 'Close' : 'ปิด'}
          </button>
        </div>
      </div>
    </div>
  );
};

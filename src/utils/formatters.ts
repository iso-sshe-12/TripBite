import type { Language } from '../i18n/LanguageContext';
import type { LogCategory, LogEntry, Trip } from '../services/storage/types';

export function formatBaht(amount: number, lang: Language = 'th'): string {
  return `฿${Math.round(amount).toLocaleString(lang === 'en' ? 'en-US' : 'th-TH')}`;
}

export function formatNumber(value: number, lang: Language = 'th'): string {
  return Math.round(value).toLocaleString(lang === 'en' ? 'en-US' : 'th-TH');
}

export function formatShortThaiDate(dateStr: string, lang: Language = 'th'): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'th-TH', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatTimestampThai(iso: string, lang: Language = 'th'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const locale = lang === 'en' ? 'en-US' : 'th-TH';
  const time = d.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (isToday) {
    return lang === 'en' ? `Today ${time}` : `วันนี้ ${time}`;
  }
  return `${d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} · ${time}`;
}

export function isSameLocalDay(iso: string, targetDate = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === targetDate.getFullYear() &&
    d.getMonth() === targetDate.getMonth() &&
    d.getDate() === targetDate.getDate()
  );
}

export function getCategoryLabelTH(category: LogCategory, lang: Language = 'th'): string {
  if (lang === 'en') {
    switch (category) {
      case 'Travel':
        return 'Travel';
      case 'Food':
        return 'Food';
      case 'Expense':
        return 'Expense';
      case 'Eco':
        return 'Eco';
    }
  }
  switch (category) {
    case 'Travel':
      return 'เที่ยว';
    case 'Food':
      return 'กิน';
    case 'Expense':
      return 'จ่าย';
    case 'Eco':
      return 'เบาโลก';
  }
}

export function getTodayYMD(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Smart Default: เลือกทริปที่กำลังเดินทางอยู่ตามช่วงวันที่ปัจจุบันก่อน
 * หากไม่มี ให้เลือกทริปล่าสุด
 */
export function resolveSmartDefaultTrip(trips: Trip[], savedTripId: string | null): Trip | null {
  if (trips.length === 0) return null;
  if (savedTripId) {
    const matched = trips.find((t) => t.trip_id === savedTripId);
    if (matched) return matched;
  }

  const today = getTodayYMD();
  const ongoing = trips.find(
    (t) => t.start_date && t.end_date && t.start_date <= today && today <= t.end_date
  );
  if (ongoing) return ongoing;

  return [...trips].sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''))[0];
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function exportLogsToCSV(logs: LogEntry[], trips: Trip[]): void {
  const tripMap = new Map(trips.map((t) => [t.trip_id, t.trip_name]));
  const headers = [
    'log_id',
    'trip_name',
    'timestamp',
    'category',
    'title',
    'calories',
    'protein',
    'amount',
    'gps_lat_lng',
    'image_url',
    'note',
    'carbon_kg',
    'eco_actions',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = logs.map((l) =>
    [
      l.log_id,
      tripMap.get(l.trip_id) || l.trip_id,
      l.timestamp,
      l.category,
      l.title,
      l.calories,
      l.protein,
      l.amount,
      l.gps_lat_lng,
      l.image_url,
      l.note,
      l.carbon_kg ?? 0,
      (l.eco_actions || []).join('|'),
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tripbite_logs_${getTodayYMD()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

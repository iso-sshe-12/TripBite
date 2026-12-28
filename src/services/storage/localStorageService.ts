import { CONFIG } from '../../config/appConfig';
import { DEFAULT_COVER_IMAGE } from '../../config/coverPresets';
import type { LogEntry, NutritionGoals, Trip } from './types';

const LEGACY_HERO_IMAGE = '/src/assets/images/hero_chiangmai_trip_1798428342461.jpg';

const LEGACY_DEMO_KEYS = [
  'tripbite_v1_demo_trips',
  'tripbite_v1_demo_logs',
] as const;

const KEYS = {
  LOCAL_TRIPS: 'tripbite_v2_local_trips',
  LOCAL_LOGS: 'tripbite_v2_local_logs',
  PENDING_TRIPS: 'tripbite_v1_pending_trips',
  PENDING_LOGS: 'tripbite_v1_pending_logs',
  GOALS: 'tripbite_v1_goals',
  ACTIVE_TRIP_ID: 'tripbite_v1_active_trip_id',
  APP_COVER: 'tripbite_v1_app_cover',
  TRIP_COVERS: 'tripbite_v1_trip_covers',
} as const;

function clearLegacyDemoKeys(): void {
  try {
    LEGACY_DEMO_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // ignore storage errors
  }
}

export function createEmptyData(): { trips: Trip[]; logs: LogEntry[] } {
  return { trips: [], logs: [] };
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // กรณีพื้นที่ LocalStorage เต็ม
  }
}

export const localStorageService = {
  getDemoData(): { trips: Trip[]; logs: LogEntry[] } {
    clearLegacyDemoKeys();
    const existingTrips = safeRead<Trip[] | null>(KEYS.LOCAL_TRIPS, null);
    const existingLogs = safeRead<LogEntry[] | null>(KEYS.LOCAL_LOGS, null);
    if (!existingTrips || !existingLogs) {
      const empty = createEmptyData();
      safeWrite(KEYS.LOCAL_TRIPS, empty.trips);
      safeWrite(KEYS.LOCAL_LOGS, empty.logs);
      return empty;
    }
    const coverMap = safeRead<Record<string, string>>(KEYS.TRIP_COVERS, {});
    const hydratedTrips = existingTrips.map((t) => {
      const mapped = coverMap[t.trip_id];
      if (mapped) return { ...t, cover_image: mapped };
      if (!t.cover_image || t.cover_image === LEGACY_HERO_IMAGE) {
        return { ...t, cover_image: DEFAULT_COVER_IMAGE };
      }
      return t;
    });
    return {
      trips: hydratedTrips,
      logs: existingLogs.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      ),
    };
  },

  saveDemoTrips(trips: Trip[]): void {
    safeWrite(KEYS.LOCAL_TRIPS, trips);
  },

  saveDemoLogs(logs: LogEntry[]): void {
    safeWrite(KEYS.LOCAL_LOGS, logs);
  },

  resetDemoData(): { trips: Trip[]; logs: LogEntry[] } {
    clearLegacyDemoKeys();
    const empty = createEmptyData();
    safeWrite(KEYS.LOCAL_TRIPS, empty.trips);
    safeWrite(KEYS.LOCAL_LOGS, empty.logs);
    safeWrite(KEYS.ACTIVE_TRIP_ID, '');
    return empty;
  },

  // คิวรายการที่บันทึกพักไว้ในเครื่องตอนออฟไลน์ (ใช้ซิงก์ขึ้น Google Drive)
  getPendingTrips(): Trip[] {
    return safeRead<Trip[]>(KEYS.PENDING_TRIPS, []);
  },

  savePendingTrips(trips: Trip[]): void {
    safeWrite(KEYS.PENDING_TRIPS, trips);
  },

  getPendingLogs(): LogEntry[] {
    return safeRead<LogEntry[]>(KEYS.PENDING_LOGS, []);
  },

  savePendingLogs(logs: LogEntry[]): void {
    safeWrite(KEYS.PENDING_LOGS, logs);
  },

  clearPendingQueue(): void {
    safeWrite(KEYS.PENDING_TRIPS, []);
    safeWrite(KEYS.PENDING_LOGS, []);
  },

  getNutritionGoals(): NutritionGoals {
    return safeRead<NutritionGoals>(KEYS.GOALS, {
      dailyCalories: CONFIG.DEFAULT_GOALS.dailyCalories,
      dailyProtein: CONFIG.DEFAULT_GOALS.dailyProtein,
    });
  },

  saveNutritionGoals(goals: NutritionGoals): void {
    safeWrite(KEYS.GOALS, goals);
  },

  getActiveTripId(): string | null {
    return safeRead<string | null>(KEYS.ACTIVE_TRIP_ID, null);
  },

  saveActiveTripId(tripId: string): void {
    safeWrite(KEYS.ACTIVE_TRIP_ID, tripId);
  },

  getAppCoverImage(): string {
    const saved = safeRead<string | null>(KEYS.APP_COVER, null);
    if (!saved || saved === LEGACY_HERO_IMAGE) {
      return DEFAULT_COVER_IMAGE;
    }
    return saved;
  },

  saveAppCoverImage(coverUrl: string): void {
    safeWrite(KEYS.APP_COVER, coverUrl);
  },

  getTripCoverMap(): Record<string, string> {
    return safeRead<Record<string, string>>(KEYS.TRIP_COVERS, {});
  },

  saveTripCover(tripId: string, coverUrl: string): void {
    const current = safeRead<Record<string, string>>(KEYS.TRIP_COVERS, {});
    safeWrite(KEYS.TRIP_COVERS, { ...current, [tripId]: coverUrl });
  },
};

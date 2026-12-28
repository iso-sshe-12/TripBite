export type LogCategory = 'Travel' | 'Food' | 'Expense' | 'Eco';

export type StorageMode = 'google_drive' | 'demo_local';

export interface Trip {
  trip_id: string;
  trip_name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  budget: number;
  cover_image?: string;
  pendingSync?: boolean;
}

export interface LogEntry {
  log_id: string;
  trip_id: string;
  timestamp: string; // ISO string
  category: LogCategory;
  title: string;
  calories: number;
  protein: number;
  amount: number;
  gps_lat_lng: string; // "lat, lng" or ""
  image_url: string;
  note: string;
  carbon_kg?: number; // ปริมาณคาร์บอน (kg CO2e) แบบไม่บังคับกรอก
  eco_actions?: string[]; // รายการกิจกรรมเบาโลก (1-tap tags)
  pendingSync?: boolean;
  localImageDataUrl?: string; // เก็บภาพบีบอัดชั่วคราวตอนออฟไลน์เพื่อรออัปโหลดขึ้น Drive
}

export interface UserProfile {
  name: string;
  email: string;
  photoUrl?: string;
}

export interface DriveStorageMetadata {
  rootFolderId: string;
  photosFolderId: string;
  spreadsheetId: string;
  spreadsheetUrl: string;
  folderUrl: string;
  newlyCreated?: boolean;
}

export interface NutritionGoals {
  dailyCalories: number;
  dailyProtein: number;
}

export interface SyncResult {
  tripsSynced: number;
  logsSynced: number;
  photosUploaded: number;
}

/**
 * Interface กลางสำหรับระบบจัดเก็บข้อมูล (Scalable Storage Adapter)
 * ในอนาคตสามารถสร้าง FirebaseStorageAdapter หรือ SupabaseStorageAdapter
 * ที่ implement interface นี้ได้ทันทีโดยไม่ต้องแก้โค้ดส่วน UI
 */
export interface IStorageAdapter {
  initUserStorage(accessToken: string): Promise<DriveStorageMetadata>;
  getTrips(accessToken: string, spreadsheetId: string): Promise<Trip[]>;
  createTrip(accessToken: string, spreadsheetId: string, trip: Trip): Promise<Trip>;
  updateTrip(accessToken: string, spreadsheetId: string, trip: Trip): Promise<Trip>;
  deleteTrip(accessToken: string, spreadsheetId: string, tripId: string): Promise<void>;
  getLogs(accessToken: string, spreadsheetId: string): Promise<LogEntry[]>;
  saveLog(accessToken: string, spreadsheetId: string, log: LogEntry): Promise<LogEntry>;
  deleteLog(accessToken: string, spreadsheetId: string, logId: string): Promise<void>;
  uploadPhoto(
    accessToken: string,
    photosFolderId: string,
    blob: Blob,
    filename: string
  ): Promise<{ fileId: string; imageUrl: string }>;
}

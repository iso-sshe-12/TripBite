import firebaseAppletConfig from '../../firebase-applet-config.json';

/**
 * ศูนย์รวมการตั้งค่าแอป TripBite
 * ------------------------------------------------------------------
 * สำหรับนำไปอัปโหลดขึ้น GitHub Pages ด้วยโปรเจกต์ Google Cloud ของคุณเอง:
 * 1) นำ OAuth 2.0 Client ID (Web Application) จาก Google Cloud Console
 *    มาใส่ใน VITE_GOOGLE_CLIENT_ID หรือวางแทนที่ค่าใน GOOGLE_CLIENT_ID ด้านล่าง
 * 2) เปลี่ยน AUTH_MODE เป็น 'gis' หากต้องการใช้ Google Identity Services โดยตรงโดยไม่ผ่าน Firebase Auth
 */
export const CONFIG = {
  // >>> ตำแหน่งใส่ Google OAuth 2.0 Client ID จาก Google Cloud Console <<<
  GOOGLE_CLIENT_ID:
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
    firebaseAppletConfig.oAuthClientId ||
    'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com',

  /**
   * 'firebase_popup': ใช้ร่วมกับ OAuth ที่ AI Studio ตั้งค่าให้อัตโนมัติ (แนะนำสำหรับทดสอบใน AI Studio)
   * 'gis': ใช้ Google Identity Services (OAuth 2.0 Client-Side ล้วน) เหมาะสำหรับอัปโหลดขึ้น GitHub Pages
   */
  AUTH_MODE: (import.meta.env.VITE_AUTH_MODE as 'firebase_popup' | 'gis' | undefined) || 'firebase_popup',

  // ขอสิทธิ์เฉพาะ Non-sensitive Scope เพื่อเข้าถึงเฉพาะไฟล์ที่แอปสร้างขึ้นเองเท่านั้น
  SCOPES: ['https://www.googleapis.com/auth/drive.file'] as const,

  // โครงสร้างโฟลเดอร์และไฟล์ใน Google Drive ของผู้ใช้ (Auto-Provisioning)
  DRIVE_FOLDER_NAME: 'MyTravelLife_Data',
  PHOTOS_FOLDER_NAME: 'Photos',
  SPREADSHEET_NAME: 'Travel_Food_Expenses_DB',

  SHEETS: {
    TRIPS: 'Trips',
    LOGS: 'Logs',
  } as const,

  HEADERS: {
    TRIPS: ['trip_id', 'trip_name', 'start_date', 'end_date', 'budget'],
    LOGS: [
      'log_id',
      'trip_id',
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
    ],
  },

  DEFAULT_GOALS: {
    dailyCalories: 2000,
    dailyProtein: 110,
  },
} as const;

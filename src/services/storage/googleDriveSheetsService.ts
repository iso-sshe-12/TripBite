import { CONFIG } from '../../config/appConfig';
import { parseEcoActionsString } from '../../config/ecoConfig';
import type {
  DriveStorageMetadata,
  IStorageAdapter,
  LogCategory,
  LogEntry,
  Trip,
} from './types';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const SHEETS_API = 'https://sheets.googleapis.com/v4/spreadsheets';

export class AuthExpiredError extends Error {
  constructor(message = 'เซสชัน Google Drive หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

async function googleFetch<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers || {}),
    },
  });

  if (response.status === 401) {
    throw new AuthExpiredError();
  }

  if (!response.ok) {
    let detail = '';
    try {
      const errBody = await response.json();
      detail = errBody?.error?.message || JSON.stringify(errBody);
    } catch {
      detail = await response.text();
    }
    throw new Error(`Google API Error (${response.status}): ${detail}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

async function findFileOrFolder(
  accessToken: string,
  name: string,
  mimeType: string,
  parentId?: string
): Promise<{ id: string; name: string } | null> {
  const escapedName = name.replace(/'/g, "\\'");
  const clauses = [
    `name = '${escapedName}'`,
    `mimeType = '${mimeType}'`,
    'trashed = false',
  ];
  if (parentId) {
    clauses.push(`'${parentId}' in parents`);
  }

  const query = encodeURIComponent(clauses.join(' and '));
  const data = await googleFetch<{ files?: Array<{ id: string; name: string }> }>(
    `${DRIVE_API}/files?q=${query}&fields=files(id,name)&spaces=drive`,
    accessToken
  );

  return data.files && data.files.length > 0 ? data.files[0] : null;
}

async function createFolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<string> {
  const metadata: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  const created = await googleFetch<{ id: string }>(
    `${DRIVE_API}/files?fields=id`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metadata),
    }
  );
  return created.id;
}

async function createSpreadsheetInFolder(
  accessToken: string,
  name: string,
  parentId: string
): Promise<string> {
  // สร้างไฟล์ Google Sheet ในโฟลเดอร์ผ่าน Drive API (ใช้ drive.file scope ได้ทันที)
  const created = await googleFetch<{ id: string }>(
    `${DRIVE_API}/files?fields=id`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.spreadsheet',
        parents: [parentId],
      }),
    }
  );
  return created.id;
}

interface SpreadsheetMeta {
  spreadsheetId: string;
  sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
}

/**
 * ตรวจสอบและสร้างแท็บ Trips และ Logs พร้อมหัวตารางให้ครบถ้วนโดยไม่ hardcode ชื่อ Sheet1
 */
async function ensureWorksheetTabsAndHeaders(
  accessToken: string,
  spreadsheetId: string
): Promise<void> {
  const meta = await googleFetch<SpreadsheetMeta>(
    `${SHEETS_API}/${spreadsheetId}?fields=spreadsheetId,sheets.properties(sheetId,title)`,
    accessToken
  );

  const existingSheets = meta.sheets || [];
  const existingTitles = new Set(
    existingSheets.map((s) => s.properties?.title || '')
  );

  const requests: Array<Record<string, unknown>> = [];

  const hasTrips = existingTitles.has(CONFIG.SHEETS.TRIPS);
  const hasLogs = existingTitles.has(CONFIG.SHEETS.LOGS);

  // หากไฟล์เพิ่งสร้างและมีแค่ 1 แท็บเริ่มต้น ให้เปลี่ยนชื่อแท็บแรกเป็น Trips เพื่อความสะอาด
  if (!hasTrips && existingSheets.length === 1 && existingSheets[0].properties?.sheetId !== undefined) {
    requests.push({
      updateSheetProperties: {
        properties: {
          sheetId: existingSheets[0].properties.sheetId,
          title: CONFIG.SHEETS.TRIPS,
        },
        fields: 'title',
      },
    });
  } else if (!hasTrips) {
    requests.push({
      addSheet: { properties: { title: CONFIG.SHEETS.TRIPS } },
    });
  }

  if (!hasLogs) {
    requests.push({
      addSheet: { properties: { title: CONFIG.SHEETS.LOGS } },
    });
  }

  if (requests.length > 0) {
    await googleFetch(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests }),
    });
  }

  // ตรวจสอบแถวหัวตารางของทั้ง 2 แท็บ (รองรับการต่อขยายคอลัมน์ carbon_kg และ eco_actions โดยไม่กระทบข้อมูลเดิม)
  const ensureHeader = async (sheetName: string, headers: readonly string[]) => {
    const endCol = String.fromCharCode(64 + headers.length);
    const range = encodeURIComponent(`${sheetName}!A1:${endCol}1`);
    const existing = await googleFetch<{ values?: string[][] }>(
      `${SHEETS_API}/${spreadsheetId}/values/${range}`,
      accessToken
    );

    const existingRow = existing.values?.[0] || [];
    const needsFullWrite = existingRow.length === 0 || existingRow[0] !== headers[0];
    const needsTrailingExtend = existingRow.length > 0 && existingRow.length < headers.length;

    if (needsFullWrite || needsTrailingExtend) {
      await googleFetch(
        `${SHEETS_API}/${spreadsheetId}/values/${range}?valueInputOption=RAW`,
        accessToken,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: [Array.from(headers)] }),
        }
      );
    }
  };

  await ensureHeader(CONFIG.SHEETS.TRIPS, CONFIG.HEADERS.TRIPS);
  await ensureHeader(CONFIG.SHEETS.LOGS, CONFIG.HEADERS.LOGS);
}

function parseCategory(raw: string | undefined): LogCategory {
  if (raw === 'Travel' || raw === 'Food' || raw === 'Expense' || raw === 'Eco') return raw;
  return 'Travel';
}

export const googleDriveSheetsService: IStorageAdapter = {
  /**
   * Auto-Provisioning:
   * ตรวจสอบ/สร้างโฟลเดอร์ MyTravelLife_Data, โฟลเดอร์ย่อย Photos,
   * และไฟล์ Google Sheets ชื่อ Travel_Food_Expenses_DB พร้อม 2 แท็บ (Trips, Logs)
   */
  async initUserStorage(accessToken: string): Promise<DriveStorageMetadata> {
    let newlyCreated = false;

    const existingRoot = await findFileOrFolder(
      accessToken,
      CONFIG.DRIVE_FOLDER_NAME,
      'application/vnd.google-apps.folder'
    );
    const rootFolderId = existingRoot
      ? existingRoot.id
      : ((newlyCreated = true), await createFolder(accessToken, CONFIG.DRIVE_FOLDER_NAME));

    const existingPhotos = await findFileOrFolder(
      accessToken,
      CONFIG.PHOTOS_FOLDER_NAME,
      'application/vnd.google-apps.folder',
      rootFolderId
    );
    const photosFolderId = existingPhotos
      ? existingPhotos.id
      : await createFolder(accessToken, CONFIG.PHOTOS_FOLDER_NAME, rootFolderId);

    const existingSheet = await findFileOrFolder(
      accessToken,
      CONFIG.SPREADSHEET_NAME,
      'application/vnd.google-apps.spreadsheet',
      rootFolderId
    );
    const spreadsheetId = existingSheet
      ? existingSheet.id
      : ((newlyCreated = true),
        await createSpreadsheetInFolder(accessToken, CONFIG.SPREADSHEET_NAME, rootFolderId));

    await ensureWorksheetTabsAndHeaders(accessToken, spreadsheetId);

    return {
      rootFolderId,
      photosFolderId,
      spreadsheetId,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
      folderUrl: `https://drive.google.com/drive/folders/${rootFolderId}`,
      newlyCreated,
    };
  },

  async getTrips(accessToken: string, spreadsheetId: string): Promise<Trip[]> {
    const range = encodeURIComponent(`${CONFIG.SHEETS.TRIPS}!A2:E1000`);
    const data = await googleFetch<{ values?: string[][] }>(
      `${SHEETS_API}/${spreadsheetId}/values/${range}`,
      accessToken
    );

    const rows = data.values || [];
    return rows
      .filter((row) => row[0] && row[1])
      .map((row) => ({
        trip_id: row[0],
        trip_name: row[1],
        start_date: row[2] || '',
        end_date: row[3] || '',
        budget: Number(row[4]) || 0,
      }));
  },

  async createTrip(accessToken: string, spreadsheetId: string, trip: Trip): Promise<Trip> {
    const range = encodeURIComponent(`${CONFIG.SHEETS.TRIPS}!A:E`);
    await googleFetch(
      `${SHEETS_API}/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      accessToken,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          values: [[trip.trip_id, trip.trip_name, trip.start_date, trip.end_date, trip.budget]],
        }),
      }
    );
    return { ...trip, pendingSync: false };
  },

  async updateTrip(accessToken: string, spreadsheetId: string, trip: Trip): Promise<Trip> {
    const rangeAll = encodeURIComponent(`${CONFIG.SHEETS.TRIPS}!A2:E1000`);
    const data = await googleFetch<{ values?: string[][] }>(
      `${SHEETS_API}/${spreadsheetId}/values/${rangeAll}`,
      accessToken
    );
    const rows = data.values || [];
    const idx = rows.findIndex((r) => r[0] === trip.trip_id);
    if (idx === -1) {
      return this.createTrip(accessToken, spreadsheetId, trip);
    }

    const rowNum = idx + 2;
    const rowRange = encodeURIComponent(`${CONFIG.SHEETS.TRIPS}!A${rowNum}:E${rowNum}`);
    await googleFetch(
      `${SHEETS_API}/${spreadsheetId}/values/${rowRange}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          values: [[trip.trip_id, trip.trip_name, trip.start_date, trip.end_date, trip.budget]],
        }),
      }
    );
    return { ...trip, pendingSync: false };
  },

  async deleteTrip(accessToken: string, spreadsheetId: string, tripId: string): Promise<void> {
    const meta = await googleFetch<SpreadsheetMeta>(
      `${SHEETS_API}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`,
      accessToken
    );
    const tripSheet = meta.sheets?.find((s) => s.properties?.title === CONFIG.SHEETS.TRIPS);
    const sheetId = tripSheet?.properties?.sheetId;
    if (sheetId === undefined) return;

    const rangeAll = encodeURIComponent(`${CONFIG.SHEETS.TRIPS}!A2:A1000`);
    const data = await googleFetch<{ values?: string[][] }>(
      `${SHEETS_API}/${spreadsheetId}/values/${rangeAll}`,
      accessToken
    );
    const idx = (data.values || []).findIndex((r) => r[0] === tripId);
    if (idx === -1) return;

    await googleFetch(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: idx + 1,
                endIndex: idx + 2,
              },
            },
          },
        ],
      }),
    });
  },

  async getLogs(accessToken: string, spreadsheetId: string): Promise<LogEntry[]> {
    const range = encodeURIComponent(`${CONFIG.SHEETS.LOGS}!A2:M5000`);
    const data = await googleFetch<{ values?: string[][] }>(
      `${SHEETS_API}/${spreadsheetId}/values/${range}`,
      accessToken
    );

    const rows = data.values || [];
    return rows
      .filter((row) => row[0] && row[4])
      .map((row) => ({
        log_id: row[0],
        trip_id: row[1] || '',
        timestamp: row[2] || new Date().toISOString(),
        category: parseCategory(row[3]),
        title: row[4] || '',
        calories: Number(row[5]) || 0,
        protein: Number(row[6]) || 0,
        amount: Number(row[7]) || 0,
        gps_lat_lng: row[8] || '',
        image_url: row[9] || '',
        note: row[10] || '',
        carbon_kg: Number(row[11]) || 0,
        eco_actions: parseEcoActionsString(row[12]),
      }))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  async saveLog(accessToken: string, spreadsheetId: string, log: LogEntry): Promise<LogEntry> {
    const range = encodeURIComponent(`${CONFIG.SHEETS.LOGS}!A:M`);
    await googleFetch(
      `${SHEETS_API}/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      accessToken,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          values: [
            [
              log.log_id,
              log.trip_id,
              log.timestamp,
              log.category,
              log.title,
              log.calories,
              log.protein,
              log.amount,
              log.gps_lat_lng,
              log.image_url,
              log.note,
              log.carbon_kg ?? 0,
              (log.eco_actions || []).join('|'),
            ],
          ],
        }),
      }
    );
    return { ...log, pendingSync: false, localImageDataUrl: undefined };
  },

  async deleteLog(accessToken: string, spreadsheetId: string, logId: string): Promise<void> {
    const meta = await googleFetch<SpreadsheetMeta>(
      `${SHEETS_API}/${spreadsheetId}?fields=sheets.properties(sheetId,title)`,
      accessToken
    );
    const logSheet = meta.sheets?.find((s) => s.properties?.title === CONFIG.SHEETS.LOGS);
    const sheetId = logSheet?.properties?.sheetId;
    if (sheetId === undefined) return;

    const rangeAll = encodeURIComponent(`${CONFIG.SHEETS.LOGS}!A2:A5000`);
    const data = await googleFetch<{ values?: string[][] }>(
      `${SHEETS_API}/${spreadsheetId}/values/${rangeAll}`,
      accessToken
    );
    const idx = (data.values || []).findIndex((r) => r[0] === logId);
    if (idx === -1) return;

    await googleFetch(`${SHEETS_API}/${spreadsheetId}:batchUpdate`, accessToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: idx + 1,
                endIndex: idx + 2,
              },
            },
          },
        ],
      }),
    });
  },

  async uploadPhoto(
    accessToken: string,
    photosFolderId: string,
    blob: Blob,
    filename: string
  ): Promise<{ fileId: string; imageUrl: string }> {
    const metadata = {
      name: filename,
      parents: [photosFolderId],
      mimeType: blob.type || 'image/jpeg',
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', blob, filename);

    const uploaded = await googleFetch<{ id: string; thumbnailLink?: string }>(
      `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,thumbnailLink`,
      accessToken,
      {
        method: 'POST',
        body: form,
      }
    );

    return {
      fileId: uploaded.id,
      imageUrl: `https://drive.google.com/thumbnail?id=${uploaded.id}&sz=w1200`,
    };
  },
};

/**
 * โหลดภาพส่วนตัวจาก Google Drive โดยแนบ Bearer Token (ป้องกันภาพไม่ขึ้นในกรณีไฟล์เป็น Private)
 */
export async function fetchDriveImageBlobUrl(
  imageUrl: string,
  accessToken: string
): Promise<string | null> {
  const match = imageUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (!match) return null;
  const fileId = match[1];
  try {
    const res = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Cloud,
  CloudOff,
  Home,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { CONFIG } from './config/appConfig';
import { DEFAULT_COVER_IMAGE } from './config/coverPresets';
import { ConnectScreen } from './components/ConnectScreen';
import { ConfirmDialog, type ConfirmDialogState } from './components/ConfirmDialog';
import { CoverPickerModal } from './components/CoverPickerModal';
import { HomeView } from './components/HomeView';
import { InsightsView } from './components/InsightsView';
import { LogDetailSheet } from './components/LogDetailSheet';
import { QuickAddSheet } from './components/QuickAddSheet';
import { SettingsSyncSheet } from './components/SettingsSyncSheet';
import { TimelineView } from './components/TimelineView';
import { TripModal } from './components/TripModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { LanguageToggle, useLanguage } from './i18n/LanguageContext';
import {
  clearInMemoryAccessToken,
  initAuthListener,
  signInWithGoogle,
  signOutGoogle,
} from './services/storage/googleAuthService';
import {
  AuthExpiredError,
  googleDriveSheetsService,
} from './services/storage/googleDriveSheetsService';
import { localStorageService } from './services/storage/localStorageService';
import type {
  DriveStorageMetadata,
  LogCategory,
  LogEntry,
  NutritionGoals,
  StorageMode,
  Trip,
  UserProfile,
} from './services/storage/types';
import {
  dataUrlToBlob,
  type CompressedImageResult,
} from './utils/imageCompressor';
import { resolveSmartDefaultTrip } from './utils/formatters';

type ActiveTab = 'home' | 'timeline' | 'insights';

export default function App() {
  const isOnline = useOnlineStatus();
  const { isEN } = useLanguage();

  // สถานะการยืนยันตัวตนและโหมดการทำงาน
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [hasEnteredApp, setHasEnteredApp] = useState(false);
  const [mode, setMode] = useState<StorageMode>('demo_local');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [driveMeta, setDriveMeta] = useState<DriveStorageMetadata | null>(null);

  // สถานะโหลด / ข้อความแจ้งเตือน
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // ข้อมูลหลัก
  const [trips, setTrips] = useState<Trip[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activeTripId, setActiveTripId] = useState<string>('');
  const [goals, setGoals] = useState<NutritionGoals>(() =>
    localStorageService.getNutritionGoals()
  );

  // คิวออฟไลน์รอซิงก์
  const [pendingTrips, setPendingTrips] = useState<Trip[]>(() =>
    localStorageService.getPendingTrips()
  );
  const [pendingLogs, setPendingLogs] = useState<LogEntry[]>(() =>
    localStorageService.getPendingLogs()
  );

  // สถานะ Navigation และ Modals
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddCategory, setQuickAddCategory] = useState<LogCategory>('Food');
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [coverPickerTrip, setCoverPickerTrip] = useState<Trip | null>(null);
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleAuthExpired = useCallback(() => {
    clearInMemoryAccessToken();
    setAccessToken(null);
    setUser(null);
    setDriveMeta(null);
    setHasEnteredApp(false);
    setAuthNotice(
      isEN
        ? 'Your Google Drive session expired. Please sign in again.'
        : 'เซสชัน Google Drive หมดอายุ กรุณากดเข้าสู่ระบบใหม่อีกครั้ง'
    );
  }, [isEN]);

  // โหลดและ Auto-Provision ข้อมูลจริงจาก Google Drive & Google Sheets
  const loadCloudWorkspace = useCallback(
    async (token: string) => {
      setIsLoadingWorkspace(true);
      try {
        const meta = await googleDriveSheetsService.initUserStorage(token);
        setDriveMeta(meta);

        const [cloudTrips, cloudLogs] = await Promise.all([
          googleDriveSheetsService.getTrips(token, meta.spreadsheetId),
          googleDriveSheetsService.getLogs(token, meta.spreadsheetId),
        ]);

        // รวมรายการที่บันทึกค้างไว้ตอนออฟไลน์เพื่อให้ผู้ใช้เห็นทันทีและกดซิงก์ได้
        const queuedTrips = localStorageService.getPendingTrips();
        const queuedLogs = localStorageService.getPendingLogs();

        const tripCoverMap = localStorageService.getTripCoverMap();
        const mergedTrips = [
          ...queuedTrips.filter((qt) => !cloudTrips.some((ct) => ct.trip_id === qt.trip_id)),
          ...cloudTrips,
        ].map((t) => ({
          ...t,
          cover_image: tripCoverMap[t.trip_id] || t.cover_image || DEFAULT_COVER_IMAGE,
        }));
        const mergedLogs = [
          ...queuedLogs.filter((ql) => !cloudLogs.some((cl) => cl.log_id === ql.log_id)),
          ...cloudLogs,
        ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        setTrips(mergedTrips);
        setLogs(mergedLogs);

        const smartTrip = resolveSmartDefaultTrip(
          mergedTrips,
          localStorageService.getActiveTripId()
        );
        setActiveTripId(smartTrip?.trip_id || '');

        if (meta.newlyCreated) {
          showToast(
            isEN
              ? `Created ${CONFIG.DRIVE_FOLDER_NAME} folder and ${CONFIG.SPREADSHEET_NAME} sheet`
              : `สร้างโฟลเดอร์ ${CONFIG.DRIVE_FOLDER_NAME} และไฟล์ ${CONFIG.SPREADSHEET_NAME} เรียบร้อยแล้ว`
          );
        }
      } catch (err) {
        if (err instanceof AuthExpiredError) {
          handleAuthExpired();
          return;
        }
        showToast(
          err instanceof Error
            ? err.message
            : isEN
            ? 'Could not load data from Google Drive. Please try again.'
            : 'ไม่สามารถโหลดข้อมูลจาก Google Drive ได้ กรุณาลองใหม่'
        );
      } finally {
        setIsLoadingWorkspace(false);
      }
    },
    [handleAuthExpired, isEN, showToast]
  );

  // ตรวจสอบสถานะ Auth ตอนเริ่มต้น
  useEffect(() => {
    const unsubscribe = initAuthListener(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setMode('google_drive');
        setHasEnteredApp(true);
        setIsCheckingAuth(false);
        void loadCloudWorkspace(token);
      },
      () => {
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [loadCloudWorkspace]);

  // เข้าใช้งาน Demo / Offline Mode
  const handleEnterDemoMode = () => {
    const demo = localStorageService.getDemoData();
    setMode('demo_local');
    setTrips(demo.trips);
    setLogs(demo.logs);
    const smartTrip = resolveSmartDefaultTrip(
      demo.trips,
      localStorageService.getActiveTripId()
    );
    setActiveTripId(smartTrip?.trip_id || '');
    setHasEnteredApp(true);
    setAuthNotice(null);
  };

  // เข้าสู่ระบบด้วย Google (เชื่อม Google Drive)
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const session = await signInWithGoogle();
      setUser(session.user);
      setAccessToken(session.accessToken);
      setMode('google_drive');
      setHasEnteredApp(true);
      setSettingsOpen(false);
      await loadCloudWorkspace(session.accessToken);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEN
          ? 'Sign-in was canceled or blocked. Please allow popups and try again.'
          : 'การเข้าสู่ระบบถูกยกเลิกหรือถูกบล็อก กรุณาอนุญาตป๊อปอัปแล้วลองใหม่';
      setAuthNotice(msg);
      if (hasEnteredApp) {
        showToast(msg);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    setUser(null);
    setAccessToken(null);
    setDriveMeta(null);
    setTrips([]);
    setLogs([]);
    setSettingsOpen(false);
    setHasEnteredApp(false);
  };

  const activeTrip = useMemo(
    () => trips.find((t) => t.trip_id === activeTripId) || trips[0] || null,
    [trips, activeTripId]
  );

  const handleSelectTrip = (tripId: string) => {
    setActiveTripId(tripId);
    localStorageService.saveActiveTripId(tripId);
  };

  const handleUpdateGoals = (nextGoals: NutritionGoals) => {
    setGoals(nextGoals);
    localStorageService.saveNutritionGoals(nextGoals);
    showToast(isEN ? 'Daily nutrition goals saved' : 'บันทึกเป้าหมายโภชนาการรายวันแล้ว');
  };

  const handleSelectTripCover = (coverUrl: string) => {
    if (!coverPickerTrip) return;
    localStorageService.saveTripCover(coverPickerTrip.trip_id, coverUrl);
    const nextTrips = trips.map((t) =>
      t.trip_id === coverPickerTrip.trip_id ? { ...t, cover_image: coverUrl } : t
    );
    setTrips(nextTrips);
    if (mode === 'demo_local') {
      localStorageService.saveDemoTrips(nextTrips);
    }
    showToast(isEN ? 'Trip cover updated' : 'อัปเดตภาพหน้าปกทริปเรียบร้อยแล้ว');
  };

  // บันทึกรายการใหม่ (รองรับทั้ง Google Drive ออนไลน์ และบันทึกพักไว้ในเครื่องตอนออฟไลน์)
  const handleSaveLog = async (
    entry: LogEntry,
    compressedPhoto: CompressedImageResult | null
  ) => {
    setIsSaving(true);
    try {
      if (mode === 'google_drive' && accessToken && driveMeta && isOnline) {
        let uploadedImageUrl = '';
        if (compressedPhoto) {
          const filename = `tripbite_${Date.now()}.jpg`;
          const uploadRes = await googleDriveSheetsService.uploadPhoto(
            accessToken,
            driveMeta.photosFolderId,
            compressedPhoto.blob,
            filename
          );
          uploadedImageUrl = uploadRes.imageUrl;
        }

        const saved = await googleDriveSheetsService.saveLog(
          accessToken,
          driveMeta.spreadsheetId,
          { ...entry, image_url: uploadedImageUrl }
        );

        setLogs((prev) => [saved, ...prev]);
        showToast(isEN ? 'Saved to Google Sheets' : 'บันทึกลง Google Sheets เรียบร้อยแล้ว');
      } else {
        // บันทึกพักไว้ใน Local Storage (ออฟไลน์ หรือ Demo Mode)
        const offlineEntry: LogEntry = {
          ...entry,
          image_url: compressedPhoto ? compressedPhoto.dataUrl : '',
          localImageDataUrl: compressedPhoto ? compressedPhoto.dataUrl : undefined,
          pendingSync: true,
        };

        const nextLogs = [offlineEntry, ...logs];
        setLogs(nextLogs);

        if (mode === 'demo_local') {
          localStorageService.saveDemoLogs(nextLogs);
        }

        const nextPendingLogs = [offlineEntry, ...pendingLogs];
        setPendingLogs(nextPendingLogs);
        localStorageService.savePendingLogs(nextPendingLogs);

        showToast(
          mode === 'google_drive'
            ? isEN
              ? 'Saved locally (offline) — ready to sync when online'
              : 'บันทึกพักไว้ในเครื่อง (ออฟไลน์) พร้อมซิงก์เมื่อต่อเน็ต'
            : isEN
            ? 'Saved locally — connect Google Drive anytime to sync'
            : 'บันทึกในเครื่องแล้ว สามารถกดซิงก์ขึ้น Google Drive ได้ภายหลัง'
        );
      }
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  // สร้างหรือแก้ไขทริป (แก้ไขบน Google Sheets จะแสดง ConfirmDialog ก่อนเสมอ)
  const handleSaveTrip = async (trip: Trip, isEdit: boolean) => {
    if (isEdit && mode === 'google_drive' && accessToken && driveMeta && isOnline) {
      setConfirmDialog({
        isOpen: true,
        title: isEN
          ? `Update trip "${trip.trip_name}" in Google Sheets?`
          : `อัปเดตข้อมูลทริป "${trip.trip_name}" ใน Google Sheets?`,
        description: isEN
          ? 'This will update the trip name, date range, and budget in the Trips tab of Travel_Food_Expenses_DB.'
          : 'ระบบจะแก้ไขอัปเดตชื่อทริป ช่วงวันที่ และงบประมาณในแท็บ Trips ของไฟล์ Travel_Food_Expenses_DB',
        details: isEN
          ? [
              `Trip name: ${trip.trip_name}`,
              `Date range: ${trip.start_date} to ${trip.end_date}`,
              `New budget: ฿${trip.budget.toLocaleString('en-US')}`,
            ]
          : [
              `ชื่อทริป: ${trip.trip_name}`,
              `ช่วงวันที่: ${trip.start_date} ถึง ${trip.end_date}`,
              `งบประมาณใหม่: ฿${trip.budget.toLocaleString('th-TH')}`,
            ],
        confirmLabel: isEN ? 'Confirm Update' : 'ยืนยันการแก้ไข',
        tone: 'primary',
        onConfirm: async () => {
          setIsConfirmBusy(true);
          try {
            const updated = await googleDriveSheetsService.updateTrip(
              accessToken,
              driveMeta.spreadsheetId,
              trip
            );
            const cover = trip.cover_image || DEFAULT_COVER_IMAGE;
            localStorageService.saveTripCover(updated.trip_id, cover);
            const updatedWithCover: Trip = { ...updated, cover_image: cover };
            setTrips((prev) =>
              prev.map((t) => (t.trip_id === updated.trip_id ? updatedWithCover : t))
            );
            showToast(
              isEN ? 'Trip updated in Google Sheets' : 'อัปเดตข้อมูลทริปใน Google Sheets แล้ว'
            );
            setConfirmDialog(null);
          } catch (err) {
            if (err instanceof AuthExpiredError) {
              setConfirmDialog(null);
              handleAuthExpired();
              return;
            }
            showToast(
              err instanceof Error
                ? err.message
                : isEN
                ? 'Could not update trip'
                : 'ไม่สามารถอัปเดตทริปได้'
            );
          } finally {
            setIsConfirmBusy(false);
          }
        },
      });
      return;
    }

    setIsSaving(true);
    try {
      const resolvedCover = trip.cover_image || DEFAULT_COVER_IMAGE;
      localStorageService.saveTripCover(trip.trip_id, resolvedCover);
      if (!isEdit && mode === 'google_drive' && accessToken && driveMeta && isOnline) {
        const created = await googleDriveSheetsService.createTrip(
          accessToken,
          driveMeta.spreadsheetId,
          trip
        );
        const createdWithCover: Trip = { ...created, cover_image: resolvedCover };
        setTrips((prev) => [createdWithCover, ...prev]);
        handleSelectTrip(created.trip_id);
        showToast(
          isEN
            ? `Created trip "${created.trip_name}" in Google Sheets`
            : `สร้างทริป "${created.trip_name}" บน Google Sheets แล้ว`
        );
      } else {
        const offlineTrip: Trip = { ...trip, cover_image: resolvedCover, pendingSync: !isEdit };
        const nextTrips = isEdit
          ? trips.map((t) => (t.trip_id === trip.trip_id ? offlineTrip : t))
          : [offlineTrip, ...trips];
        setTrips(nextTrips);
        handleSelectTrip(offlineTrip.trip_id);

        if (mode === 'demo_local') {
          localStorageService.saveDemoTrips(nextTrips);
        }

        if (!isEdit) {
          const nextPendingTrips = [offlineTrip, ...pendingTrips];
          setPendingTrips(nextPendingTrips);
          localStorageService.savePendingTrips(nextPendingTrips);
        }
        showToast(
          isEdit
            ? isEN
              ? 'Trip updated locally'
              : 'อัปเดตทริปในเครื่องแล้ว'
            : isEN
            ? 'Trip created locally'
            : 'สร้างทริปในเครื่องแล้ว'
        );
      }
    } catch (err) {
      if (err instanceof AuthExpiredError) {
        handleAuthExpired();
        return;
      }
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  // ลบรายการบันทึก (แสดง ConfirmDialog เสมอ)
  const handleRequestDeleteLog = (log: LogEntry) => {
    setConfirmDialog({
      isOpen: true,
      title: isEN ? `Delete "${log.title}"?` : `ลบรายการ "${log.title}"?`,
      description:
        mode === 'google_drive' && !log.pendingSync
          ? isEN
            ? 'This entry will be permanently removed from the Logs tab in your Google Sheets (Travel_Food_Expenses_DB).'
            : 'รายการนี้จะถูกลบออกจากแท็บ Logs ใน Google Sheets (Travel_Food_Expenses_DB) ของคุณอย่างถาวร'
          : isEN
          ? 'This entry will be removed from your local device storage.'
          : 'รายการนี้จะถูกลบออกจากพื้นที่จัดเก็บในเครื่องของคุณ',
      details: isEN
        ? [
            `Entry: ${log.title}`,
            log.amount > 0 ? `Amount: ฿${log.amount.toLocaleString('en-US')}` : 'No expense amount',
          ]
        : [
            `รายการ: ${log.title}`,
            log.amount > 0 ? `จำนวนเงิน: ฿${log.amount.toLocaleString('th-TH')}` : 'ไม่มีค่าใช้จ่าย',
          ],
      confirmLabel: isEN ? 'Delete Entry' : 'ลบรายการ',
      tone: 'danger',
      onConfirm: async () => {
        setIsConfirmBusy(true);
        try {
          if (mode === 'google_drive' && accessToken && driveMeta && !log.pendingSync) {
            await googleDriveSheetsService.deleteLog(
              accessToken,
              driveMeta.spreadsheetId,
              log.log_id
            );
          }

          const nextLogs = logs.filter((l) => l.log_id !== log.log_id);
          setLogs(nextLogs);
          if (mode === 'demo_local') {
            localStorageService.saveDemoLogs(nextLogs);
          }

          const nextPending = pendingLogs.filter((l) => l.log_id !== log.log_id);
          setPendingLogs(nextPending);
          localStorageService.savePendingLogs(nextPending);

          setSelectedLog(null);
          setConfirmDialog(null);
          showToast(isEN ? 'Entry deleted' : 'ลบรายการเรียบร้อยแล้ว');
        } catch (err) {
          if (err instanceof AuthExpiredError) {
            setConfirmDialog(null);
            handleAuthExpired();
            return;
          }
          showToast(
            err instanceof Error
              ? err.message
              : isEN
              ? 'Could not delete entry'
              : 'ไม่สามารถลบรายการได้'
          );
        } finally {
          setIsConfirmBusy(false);
        }
      },
    });
  };

  // ลบทริป (แสดง ConfirmDialog เสมอ)
  const handleRequestDeleteTrip = (trip: Trip) => {
    setTripModalOpen(false);
    setConfirmDialog({
      isOpen: true,
      title: isEN ? `Delete trip "${trip.trip_name}"?` : `ลบทริป "${trip.trip_name}"?`,
      description:
        mode === 'google_drive' && !trip.pendingSync
          ? isEN
            ? 'This trip will be permanently removed from the Trips tab in your Google Sheets.'
            : 'ทริปนี้จะถูกลบออกจากแท็บ Trips ใน Google Sheets ของคุณอย่างถาวร'
          : isEN
          ? 'This trip will be removed from your local device storage.'
          : 'ทริปนี้จะถูกลบออกจากเครื่องของคุณ',
      confirmLabel: isEN ? 'Delete Trip' : 'ลบทริป',
      tone: 'danger',
      onConfirm: async () => {
        setIsConfirmBusy(true);
        try {
          if (mode === 'google_drive' && accessToken && driveMeta && !trip.pendingSync) {
            await googleDriveSheetsService.deleteTrip(
              accessToken,
              driveMeta.spreadsheetId,
              trip.trip_id
            );
          }

          const nextTrips = trips.filter((t) => t.trip_id !== trip.trip_id);
          setTrips(nextTrips);
          if (mode === 'demo_local') {
            localStorageService.saveDemoTrips(nextTrips);
          }
          const nextPendingTrips = pendingTrips.filter((t) => t.trip_id !== trip.trip_id);
          setPendingTrips(nextPendingTrips);
          localStorageService.savePendingTrips(nextPendingTrips);

          if (activeTripId === trip.trip_id) {
            setActiveTripId(nextTrips[0]?.trip_id || '');
          }
          setConfirmDialog(null);
          showToast(isEN ? 'Trip deleted' : 'ลบทริปเรียบร้อยแล้ว');
        } catch (err) {
          if (err instanceof AuthExpiredError) {
            setConfirmDialog(null);
            handleAuthExpired();
            return;
          }
          showToast(
            err instanceof Error
              ? err.message
              : isEN
              ? 'Could not delete trip'
              : 'ไม่สามารถลบทริปได้'
          );
        } finally {
          setIsConfirmBusy(false);
        }
      },
    });
  };

  // ซิงก์รายการออฟไลน์ขึ้น Google Drive (แสดง ConfirmDialog ยืนยันก่อนเขียนข้อมูล)
  const handleRequestSyncToDrive = () => {
    if (!isOnline) {
      showToast(
        isEN
          ? 'You are offline. Connect to the internet before syncing to Google Drive.'
          : 'ขณะนี้ออฟไลน์ กรุณาเชื่อมต่ออินเทอร์เน็ตก่อนซิงก์ขึ้น Google Drive'
      );
      return;
    }

    if (mode !== 'google_drive' || !accessToken || !driveMeta) {
      setSettingsOpen(true);
      showToast(
        isEN
          ? 'Connect your Google Drive account first to sync saved items.'
          : 'กรุณาเชื่อมต่อบัญชี Google Drive ก่อนซิงก์รายการที่บันทึกไว้'
      );
      return;
    }

    const totalPending = pendingTrips.length + pendingLogs.length;
    if (totalPending === 0) {
      void loadCloudWorkspace(accessToken);
      showToast(
        isEN ? 'Refreshed latest data from Google Drive' : 'อัปเดตข้อมูลล่าสุดจาก Google Drive แล้ว'
      );
      return;
    }

    const photosToUpload = pendingLogs.filter((l) => !!l.localImageDataUrl).length;

    setConfirmDialog({
      isOpen: true,
      title: isEN ? 'Sync offline data to Google Drive?' : 'ซิงก์ข้อมูลออฟไลน์ขึ้น Google Drive?',
      description: isEN
        ? `Offline items will be uploaded to your ${CONFIG.DRIVE_FOLDER_NAME} folder and ${CONFIG.SPREADSHEET_NAME} sheet.`
        : `ระบบจะอัปโหลดรายการที่บันทึกพักไว้ในเครื่องไปยังโฟลเดอร์ ${CONFIG.DRIVE_FOLDER_NAME} และไฟล์ ${CONFIG.SPREADSHEET_NAME} ของคุณ`,
      details: isEN
        ? [
            `New trips to add to Trips tab: ${pendingTrips.length}`,
            `New logs to add to Logs tab: ${pendingLogs.length}`,
            `Photos to upload to Photos folder: ${photosToUpload}`,
          ]
        : [
            `ทริปใหม่ที่จะเพิ่มลงแท็บ Trips: ${pendingTrips.length} รายการ`,
            `บันทึกใหม่ที่จะเพิ่มลงแท็บ Logs: ${pendingLogs.length} รายการ`,
            `รูปภาพที่จะอัปโหลดลงโฟลเดอร์ Photos: ${photosToUpload} รูป`,
          ],
      confirmLabel: isEN ? 'Sync to Drive' : 'ยืนยันซิงก์ขึ้น Drive',
      tone: 'primary',
      onConfirm: async () => {
        setIsConfirmBusy(true);
        setIsSyncing(true);
        try {
          for (const t of pendingTrips) {
            await googleDriveSheetsService.createTrip(
              accessToken,
              driveMeta.spreadsheetId,
              t
            );
          }

          for (const l of pendingLogs) {
            let finalImageUrl = l.image_url;
            if (l.localImageDataUrl) {
              const blob = dataUrlToBlob(l.localImageDataUrl);
              const uploaded = await googleDriveSheetsService.uploadPhoto(
                accessToken,
                driveMeta.photosFolderId,
                blob,
                `tripbite_sync_${Date.now()}.jpg`
              );
              finalImageUrl = uploaded.imageUrl;
            }
            await googleDriveSheetsService.saveLog(
              accessToken,
              driveMeta.spreadsheetId,
              { ...l, image_url: finalImageUrl, pendingSync: false }
            );
          }

          localStorageService.clearPendingQueue();
          setPendingTrips([]);
          setPendingLogs([]);
          setConfirmDialog(null);
          await loadCloudWorkspace(accessToken);
          showToast(
            isEN
              ? `Synced ${totalPending} items to Google Drive`
              : `ซิงก์ข้อมูล ${totalPending} รายการขึ้น Google Drive สำเร็จแล้ว`
          );
        } catch (err) {
          if (err instanceof AuthExpiredError) {
            setConfirmDialog(null);
            handleAuthExpired();
            return;
          }
          showToast(
            err instanceof Error
              ? err.message
              : isEN
              ? 'An error occurred while syncing'
              : 'เกิดข้อผิดพลาดระหว่างซิงก์ข้อมูล'
          );
        } finally {
          setIsConfirmBusy(false);
          setIsSyncing(false);
        }
      },
    });
  };

  const handleResetDemoData = () => {
    const fresh = localStorageService.resetDemoData();
    localStorageService.clearPendingQueue();
    setPendingTrips([]);
    setPendingLogs([]);
    setTrips(fresh.trips);
    setLogs(fresh.logs);
    setActiveTripId(fresh.trips[0]?.trip_id || '');
    setSettingsOpen(false);
    showToast(isEN ? 'Local data cleared' : 'ล้างข้อมูลในเครื่องเรียบร้อยแล้ว');
  };

  // หน้าจอโหลดสถานะ Auth เริ่มต้น
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-2xl bg-[#FF7A45] flex items-center justify-center text-white font-bold shadow-sm shadow-[#FF7A45]/30">
            TB
          </div>
          <p className="text-sm text-[#475569]">
            {isEN ? 'Checking connection...' : 'กำลังตรวจสอบการเชื่อมต่อ...'}
          </p>
        </div>
      </div>
    );
  }

  // หน้าจอเชื่อมต่อก่อนเข้าแอป
  if (!hasEnteredApp) {
    return (
      <ConnectScreen
        onSignIn={handleGoogleSignIn}
        onEnterDemoMode={handleEnterDemoMode}
        isSigningIn={isSigningIn}
        notice={authNotice}
        isOnline={isOnline}
      />
    );
  }

  const totalPendingCount = pendingTrips.length + pendingLogs.length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar: 3 โซนบนเดสก์ท็อป และ Compact 54px บนมือถือ */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[54px] lg:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark เดี่ยว */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF7A45]"
          >
            Trip<span className="text-[#FF7A45]">Bite</span>
          </button>

          {/* Zone 2: Desktop Navigation Links (4 ลิงก์บรรทัดเดียว) */}
          <nav
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
            aria-label={isEN ? 'Main menu' : 'เมนูหลัก'}
          >
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                activeTab === 'home'
                  ? 'text-[#EA632E] font-semibold underline underline-offset-8 decoration-2 decoration-[#FF7A45]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {isEN ? 'Home' : 'หน้าหลัก'}
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickAddCategory('Food');
                setQuickAddOpen(true);
              }}
              className="whitespace-nowrap shrink-0 py-1 text-[#475569] hover:text-[#EA632E] transition-colors"
            >
              {isEN ? 'Quick Add' : 'บันทึกด่วน'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                activeTab === 'timeline'
                  ? 'text-[#EA632E] font-semibold underline underline-offset-8 decoration-2 decoration-[#FF7A45]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {isEN ? 'Timeline' : 'ไทม์ไลน์'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('insights')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                activeTab === 'insights'
                  ? 'text-[#EA632E] font-semibold underline underline-offset-8 decoration-2 decoration-[#FF7A45]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {isEN ? 'Insights' : 'สรุปยอด'}
            </button>
          </nav>

          {/* Zone 3: Language Switcher + Storage / Sync Action */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle compact />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="min-h-[36px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] transition-colors text-xs sm:text-sm font-medium text-[#0F172A] inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
            >
              {!isOnline ? (
                <CloudOff className="w-4 h-4 text-[#FF7A45] shrink-0" />
              ) : isSyncing ? (
                <RefreshCw className="w-4 h-4 text-[#0EA5E9] animate-spin shrink-0" />
              ) : (
                <Cloud className="w-4 h-4 text-[#0EA5E9] shrink-0" />
              )}
              <span>
                {mode === 'google_drive'
                  ? totalPendingCount > 0
                    ? isEN
                      ? `Sync (${totalPendingCount})`
                      : `รอซิงก์ (${totalPendingCount})`
                    : 'Google Drive'
                  : totalPendingCount > 0
                  ? isEN
                    ? `Offline (${totalPendingCount})`
                    : `ออฟไลน์ (${totalPendingCount})`
                  : isEN
                  ? 'Offline'
                  : 'โหมดออฟไลน์'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* แจ้งเตือนเมื่ออินเทอร์เน็ตขาดหาย */}
      {!isOnline && (
        <div className="bg-[#FFF7ED] border-b border-[#FED7AA] px-4 py-2 text-center text-xs font-medium text-[#C2410C]">
          {isEN
            ? 'Offline Mode — new entries are saved locally and can be synced to Google Drive once online'
            : 'โหมดออฟไลน์ — รายการใหม่จะถูกบันทึกพักไว้ในเครื่องและซิงก์ขึ้น Google Drive ได้เมื่อกลับมาออนไลน์'}
        </div>
      )}

      {/* พื้นที่เนื้อหาหลัก */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 lg:pb-12">
        {isLoadingWorkspace ? (
          <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-72 rounded-3xl bg-[#E2E8F0]" />
              <div className="lg:col-span-5 space-y-4">
                <div className="h-24 rounded-2xl bg-[#E2E8F0]" />
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-24 rounded-2xl bg-[#E2E8F0]" />
                  <div className="h-24 rounded-2xl bg-[#E2E8F0]" />
                </div>
                <div className="h-20 rounded-2xl bg-[#E2E8F0]" />
              </div>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeView
                trips={trips}
                activeTrip={activeTrip}
                logs={logs}
                goals={goals}
                mode={mode}
                pendingCount={totalPendingCount}
                isOnline={isOnline}
                accessToken={accessToken}
                onSelectTrip={handleSelectTrip}
                onOpenNewTrip={() => {
                  setEditingTrip(null);
                  setTripModalOpen(true);
                }}
                onOpenEditTrip={(trip) => {
                  setEditingTrip(trip);
                  setTripModalOpen(true);
                }}
                onOpenCoverPicker={(trip) => setCoverPickerTrip(trip)}
                onOpenQuickAdd={(cat) => {
                  setQuickAddCategory(cat || 'Food');
                  setQuickAddOpen(true);
                }}
                onSelectLog={(log) => setSelectedLog(log)}
                onGoToTimeline={() => setActiveTab('timeline')}
                onRequestSync={handleRequestSyncToDrive}
              />
            )}

            {activeTab === 'timeline' && (
              <TimelineView
                trips={trips}
                logs={logs}
                activeTripId={activeTrip?.trip_id || 'ALL'}
                accessToken={accessToken}
                onSelectLog={(log) => setSelectedLog(log)}
                onOpenQuickAdd={() => {
                  setQuickAddCategory('Food');
                  setQuickAddOpen(true);
                }}
              />
            )}

            {activeTab === 'insights' && (
              <InsightsView
                trips={trips}
                logs={logs}
                activeTripId={activeTrip?.trip_id || 'ALL'}
                goals={goals}
                onUpdateGoals={handleUpdateGoals}
              />
            )}
          </>
        )}
      </main>

      {/* Bottom Navigation Bar 4 เมนู (Mobile-First, กดง่ายด้วยมือเดียว) */}
      <nav
        aria-label={isEN ? 'Bottom navigation' : 'แถบนำทางด้านล่าง'}
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-16 max-w-lg mx-auto px-2">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              activeTab === 'home' ? 'text-[#FF7A45]' : 'text-[#64748B]'
            }`}
          >
            <Home className="w-5 h-5" strokeWidth={activeTab === 'home' ? 2.4 : 1.9} />
            <span className="text-[11px] font-medium whitespace-nowrap">
              {isEN ? 'Home' : 'หน้าหลัก'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickAddCategory('Food');
              setQuickAddOpen(true);
            }}
            className="min-h-[48px] flex flex-col items-center justify-center"
            aria-label={isEN ? 'Quick Add' : 'บันทึกด่วน'}
          >
            <span className="w-11 h-11 rounded-2xl bg-[#FF7A45] text-white shadow-md shadow-[#FF7A45]/30 flex items-center justify-center active:scale-95 transition-transform">
              <Plus className="w-6 h-6" strokeWidth={2.4} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              activeTab === 'timeline' ? 'text-[#FF7A45]' : 'text-[#64748B]'
            }`}
          >
            <Clock className="w-5 h-5" strokeWidth={activeTab === 'timeline' ? 2.4 : 1.9} />
            <span className="text-[11px] font-medium whitespace-nowrap">
              {isEN ? 'Timeline' : 'ไทม์ไลน์'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('insights')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              activeTab === 'insights' ? 'text-[#FF7A45]' : 'text-[#64748B]'
            }`}
          >
            <BarChart3 className="w-5 h-5" strokeWidth={activeTab === 'insights' ? 2.4 : 1.9} />
            <span className="text-[11px] font-medium whitespace-nowrap">
              {isEN ? 'Insights' : 'สรุปยอด'}
            </span>
          </button>
        </div>
      </nav>

      {/* ปุ่มลอยบันทึกด่วนสำหรับเดสก์ท็อป (สีส้มหลัก #FF7A45) */}
      <button
        type="button"
        onClick={() => {
          setQuickAddCategory('Food');
          setQuickAddOpen(true);
        }}
        className="hidden lg:inline-flex fixed bottom-7 right-7 z-30 min-h-[50px] px-5 rounded-2xl bg-[#FF7A45] text-white text-sm font-semibold shadow-lg shadow-[#FF7A45]/30 hover:bg-[#EA632E] active:scale-[0.98] transition-all items-center gap-2"
      >
        <Plus className="w-5 h-5" />
        <span>{isEN ? 'Quick Add' : 'บันทึกด่วน'}</span>
      </button>

      {/* Toast แจ้งเตือนสั้นๆ */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)] rounded-2xl bg-[#0F172A] text-white px-4 py-3 text-xs sm:text-sm font-medium shadow-xl text-center"
        >
          {toastMessage}
        </div>
      )}

      {/* Modals & Sheets */}
      <QuickAddSheet
        isOpen={quickAddOpen}
        trips={trips}
        activeTripId={activeTrip?.trip_id || ''}
        initialCategory={quickAddCategory}
        isSaving={isSaving}
        onClose={() => setQuickAddOpen(false)}
        onCreateTripPrompt={() => {
          setQuickAddOpen(false);
          setEditingTrip(null);
          setTripModalOpen(true);
        }}
        onSave={handleSaveLog}
      />

      <TripModal
        isOpen={tripModalOpen}
        editingTrip={editingTrip}
        isSaving={isSaving}
        onClose={() => setTripModalOpen(false)}
        onSave={handleSaveTrip}
        onDelete={handleRequestDeleteTrip}
      />

      <LogDetailSheet
        log={selectedLog}
        trips={trips}
        accessToken={accessToken}
        onClose={() => setSelectedLog(null)}
        onRequestDelete={handleRequestDeleteLog}
      />

      <SettingsSyncSheet
        isOpen={settingsOpen}
        mode={mode}
        user={user}
        driveMeta={driveMeta}
        pendingTripsCount={pendingTrips.length}
        pendingLogsCount={pendingLogs.length}
        isOnline={isOnline}
        isSigningIn={isSigningIn}
        isSyncing={isSyncing}
        onClose={() => setSettingsOpen(false)}
        onSignInGoogle={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onRequestSync={handleRequestSyncToDrive}
        onRefreshCloud={() => {
          if (accessToken) void loadCloudWorkspace(accessToken);
        }}
        onResetDemoData={handleResetDemoData}
      />

      <CoverPickerModal
        isOpen={!!coverPickerTrip}
        currentCover={coverPickerTrip?.cover_image || DEFAULT_COVER_IMAGE}
        tripName={coverPickerTrip?.trip_name}
        onClose={() => setCoverPickerTrip(null)}
        onSelectCover={handleSelectTripCover}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        isBusy={isConfirmBusy}
        onClose={() => {
          if (!isConfirmBusy) setConfirmDialog(null);
        }}
      />
    </div>
  );
}

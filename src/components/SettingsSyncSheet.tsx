import React from 'react';
import {
  Cloud,
  CloudUpload,
  ExternalLink,
  FolderOpen,
  Globe,
  HardDrive,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sheet,
  X,
} from 'lucide-react';
import { CONFIG } from '../config/appConfig';
import { LanguageToggle, useLanguage } from '../i18n/LanguageContext';
import type {
  DriveStorageMetadata,
  StorageMode,
  UserProfile,
} from '../services/storage/types';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsSyncSheetProps {
  isOpen: boolean;
  mode: StorageMode;
  user: UserProfile | null;
  driveMeta: DriveStorageMetadata | null;
  pendingTripsCount: number;
  pendingLogsCount: number;
  isOnline: boolean;
  isSigningIn: boolean;
  isSyncing: boolean;
  onClose: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onRequestSync: () => void;
  onRefreshCloud: () => void;
  onResetDemoData: () => void;
}

export const SettingsSyncSheet: React.FC<SettingsSyncSheetProps> = ({
  isOpen,
  mode,
  user,
  driveMeta,
  pendingTripsCount,
  pendingLogsCount,
  isOnline,
  isSigningIn,
  isSyncing,
  onClose,
  onSignInGoogle,
  onSignOut,
  onRequestSync,
  onRefreshCloud,
  onResetDemoData,
}) => {
  const { isEN } = useLanguage();

  if (!isOpen) return null;

  const totalPending = pendingTripsCount + pendingLogsCount;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
          <div>
            <h2 id="settings-sheet-title" className="text-base font-bold text-[#0F172A]">
              {isEN ? 'Settings, Language & Sync' : 'ตั้งค่า ภาษา และซิงก์ข้อมูล'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {mode === 'google_drive'
                ? isEN
                  ? 'Connected to your private Google Drive'
                  : 'เชื่อมต่อ Google Drive ส่วนตัวแล้ว'
                : isEN
                ? 'Offline mode (Local Storage)'
                : 'โหมดออฟไลน์ (เก็บข้อมูลในเครื่อง)'}
            </p>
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

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 pb-safe">
          {/* เมนูเลือกภาษา (ไทย / อังกฤษ) */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4 text-[#0EA5E9]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {isEN ? 'Language' : 'ภาษา / Language'}
                </p>
                <p className="text-xs text-[#64748B] truncate">
                  {isEN ? 'Switch between Thai and English' : 'สลับภาษาไทยและภาษาอังกฤษได้ทันที'}
                </p>
              </div>
            </div>
            <LanguageToggle />
          </div>

          {/* สถานะบัญชีและการเชื่อมต่อ */}
          {mode === 'google_drive' && user ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">{user.name}</p>
                  <p className="text-xs text-[#64748B] truncate">{user.email}</p>
                </div>
                <span className="text-xs font-semibold text-[#0284C7] whitespace-nowrap inline-flex items-center gap-1">
                  <Cloud className="w-3.5 h-3.5 text-[#0EA5E9]" />
                  Google Drive
                </span>
              </div>

              {driveMeta && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#E2E8F0]">
                  <a
                    href={driveMeta.folderUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F0F9FF] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <FolderOpen className="w-4 h-4 text-[#0EA5E9] shrink-0" />
                      <span className="truncate">{CONFIG.DRIVE_FOLDER_NAME}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  </a>
                  <a
                    href={driveMeta.spreadsheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#ECFDF5] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Sheet className="w-4 h-4 text-[#10B981] shrink-0" />
                      <span className="truncate">{CONFIG.SPREADSHEET_NAME}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  </a>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onRefreshCloud}
                  disabled={!isOnline || isSyncing}
                  className="flex-1 min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] bg-white text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 text-[#0EA5E9] ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isEN ? 'Refresh Data' : 'โหลดข้อมูลล่าสุด'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[44px] px-4 rounded-xl border border-[#FECDD3] bg-white text-xs sm:text-sm font-medium text-[#E11D48] hover:bg-[#FFF1F2] inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{isEN ? 'Sign Out' : 'ออกจากระบบ'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <HardDrive className="w-5 h-5 text-[#0EA5E9] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {isEN
                      ? 'Using Offline Mode (Local Storage)'
                      : 'กำลังใช้งานโหมดออฟไลน์ (เก็บในเครื่อง)'}
                  </p>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    {isEN ? (
                      <>
                        Your entries are saved locally in your browser. Connect your Google account
                        to auto-create the{' '}
                        <code className="font-mono text-[#0284C7]">{CONFIG.DRIVE_FOLDER_NAME}</code>{' '}
                        folder and sync to your own Google Sheets.
                      </>
                    ) : (
                      <>
                        ข้อมูลถูกบันทึกพักไว้ในเบราว์เซอร์ของคุณ เชื่อมต่อบัญชี Google เพื่อสร้างโฟลเดอร์{' '}
                        <code className="font-mono text-[#0284C7]">{CONFIG.DRIVE_FOLDER_NAME}</code>{' '}
                        และซิงก์ลง Google Sheets ส่วนตัวได้ทันที
                      </>
                    )}
                  </p>
                </div>
              </div>
              <GoogleSignInButton
                onClick={onSignInGoogle}
                loading={isSigningIn}
                disabled={!isOnline}
                label={isEN ? 'Connect Google Drive Now' : 'เชื่อมต่อ Google Drive ตอนนี้'}
                className="w-full"
              />
              <button
                type="button"
                onClick={onResetDemoData}
                className="w-full min-h-[40px] rounded-xl text-xs font-medium text-[#475569] hover:bg-[#E2E8F0]/60 inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isEN ? 'Clear All Local Data' : 'ล้างข้อมูลในเครื่องทั้งหมด'}</span>
              </button>
            </div>
          )}

          {/* คิวซิงก์ออฟไลน์ */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {isEN ? 'Sync Offline Entries' : 'ซิงก์รายการที่บันทึกออฟไลน์'}
              </h3>
              <span className="text-xs font-mono text-[#64748B] tabular-nums">
                {isEN ? `${totalPending} pending` : `รอซิงก์ ${totalPending} รายการ`}
              </span>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {totalPending > 0
                ? isEN
                  ? `${pendingTripsCount} trip(s) and ${pendingLogsCount} log(s) saved locally, ready to upload to Google Sheets and your Photos folder.`
                  : `มีทริป ${pendingTripsCount} รายการ และบันทึก ${pendingLogsCount} รายการที่เก็บพักไว้ในเครื่อง พร้อมอัปโหลดขึ้น Google Sheets และโฟลเดอร์ Photos`
                : isEN
                ? 'No pending offline items. All data is up to date.'
                : 'ยังไม่มีรายการค้างซิงก์ ข้อมูลทั้งหมดเป็นปัจจุบันแล้ว'}
            </p>
            <button
              type="button"
              onClick={onRequestSync}
              disabled={!isOnline || isSyncing || totalPending === 0}
              className="w-full min-h-[46px] rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-45"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {isSyncing
                  ? isEN
                    ? 'Syncing to Google Drive...'
                    : 'กำลังซิงก์ขึ้น Google Drive...'
                  : 'Sync to Google Drive'}
              </span>
            </button>
          </div>

          {/* ติดตั้ง PWA */}
          <PWAInstallButton />

          {/* ข้อมูลตำแหน่ง Client ID สำหรับนำไป Deploy GitHub Pages */}
          <details className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
            <summary className="font-semibold text-[#0F172A] cursor-pointer select-none">
              {isEN
                ? 'Client ID Setup for GitHub Pages Deployment'
                : 'ตั้งค่า Client ID สำหรับอัปโหลดขึ้น GitHub Pages'}
            </summary>
            <div className="mt-3 space-y-2 leading-relaxed">
              <p>
                {isEN ? (
                  <>
                    Open <code className="font-mono text-[#EA632E]">src/config/appConfig.ts</code>{' '}
                    and paste your OAuth 2.0 Client ID from Google Cloud Console into{' '}
                    <code className="font-mono text-[#EA632E]">CONFIG.GOOGLE_CLIENT_ID</code>.
                  </>
                ) : (
                  <>
                    เปิดไฟล์ <code className="font-mono text-[#EA632E]">src/config/appConfig.ts</code>{' '}
                    แล้วนำ OAuth 2.0 Client ID จาก Google Cloud Console มาใส่ใน{' '}
                    <code className="font-mono text-[#EA632E]">CONFIG.GOOGLE_CLIENT_ID</code>
                  </>
                )}
              </p>
              <p>
                {isEN ? 'OAuth scope used: ' : 'ขอบเขตสิทธิ์ที่ใช้: '}
                <code className="font-mono">{CONFIG.SCOPES[0]}</code> (Non-sensitive Scope)
              </p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
};

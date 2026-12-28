import React from 'react';
import { Cloud, FolderLock, HardDrive, Leaf, ShieldCheck, Utensils, Wallet } from 'lucide-react';
import { CONFIG } from '../config/appConfig';
import { LanguageToggle, useLanguage } from '../i18n/LanguageContext';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PWAInstallButton } from './PWAInstallButton';

interface ConnectScreenProps {
  onSignIn: () => void;
  onEnterDemoMode: () => void;
  isSigningIn: boolean;
  notice?: string | null;
  isOnline: boolean;
}

const HERO_COLLAGE_PHOTOS = [
  {
    src: '/assets/aistudio/20250102_072313_fe6e15e5.jpg',
    altTh: 'ภาพชนแก้วกาแฟสีเหลืองริมสะพานยามเช้า',
    altEn: 'Clinking yellow coffee mugs by the riverside bridge at sunrise',
    imgClass: 'object-cover object-[56%_55%]',
  },
  {
    src: '/assets/aistudio/20241231_065131_d5ce69bc.jpg',
    altTh: 'ภาพดอกไม้สีขาวรับลมเช้า',
    altEn: 'Morning white blossom with dew',
    imgClass: 'object-cover object-[56%_55%]',
  },
  {
    src: '/assets/aistudio/20241231_065001_d5576bc4.jpg',
    altTh: 'ภาพที่พักในสายหมอกยามเช้า',
    altEn: 'Minimalist mountain villas in morning mist',
    imgClass: 'object-cover object-[48%_48%]',
  },
  {
    src: '/assets/aistudio/Screenshot_20241231_085238_Gallery_ef0cd722.jpg',
    altTh: 'ภาพกาแฟดริปไม้ไผ่วิวภูเขา',
    altEn: 'Handcrafted bamboo drip coffee overlooking misty hills',
    imgClass: 'object-cover object-[50%_52%] scale-[1.24]',
  },
];

export const ConnectScreen: React.FC<ConnectScreenProps> = ({
  onSignIn,
  onEnterDemoMode,
  isSigningIn,
  notice,
  isOnline,
}) => {
  const { isEN } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4">
        <span className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0">
          Trip<span className="text-[#FF7A45]">Bite</span>
        </span>
        <div className="flex items-center gap-2.5 shrink-0">
          <LanguageToggle />
          <PWAInstallButton compact />
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* คอลัมน์ซ้าย: ข้อความหลักและการเชื่อมต่อ */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide flex flex-wrap items-center gap-1.5">
              <span className="text-[#059669]">{isEN ? 'Mindful Spend' : 'เบาใจ'}</span>
              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
              <span className="text-[#EA632E]">{isEN ? 'Mindful Bite' : 'เบากาย'}</span>
              <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
              <span className="text-[#0284C7]">{isEN ? 'Mindful Trip' : 'เบาโลก'}</span>
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-[1.2] [text-wrap:balance]">
              {isEN
                ? 'Spend mindfully, savor every bite, and travel lightly — stored in your own Google Drive'
                : 'ใช้จ่ายอย่างเบาใจ กินอย่างเบากาย และเที่ยวอย่างเบาโลก ไว้ใน Google Drive ของคุณเอง'}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#475569] leading-relaxed max-w-xl">
              {isEN
                ? 'Log trip budgets, calories, protein, GPS check-ins, eco-friendly habits, and carbon footprint in one entry. Folders and Google Sheets are created automatically — 100% user-owned and offline-ready.'
                : 'บันทึกงบทริป แคลอรี่ โปรตีน พิกัด GPS พร้อมกิจกรรมรักษ์โลกและคาร์บอนฟุตพรินต์ครบจบในรายการเดียว สร้างโฟลเดอร์และไฟล์ Google Sheets ให้อัตโนมัติ ข้อมูลเป็นของคุณ 100% พร้อมใช้งานออฟไลน์'}
            </p>

            {/* จุดเด่นด้านความเป็นส่วนตัว */}
            <div className="mt-7 space-y-3 border-t border-[#E2E8F0] pt-6">
              <div className="flex items-start gap-3">
                <FolderLock className="w-5 h-5 text-[#0EA5E9] shrink-0 mt-0.5" />
                <div className="text-sm text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">
                    {isEN ? 'App-only file access' : 'สิทธิ์เฉพาะไฟล์ของแอป'}
                  </span>
                  <span className="mx-1.5 text-[#94A3B8]">·</span>
                  <span>
                    {isEN ? (
                      <>
                        Only accesses the <code className="font-mono text-xs text-[#0284C7]">{CONFIG.DRIVE_FOLDER_NAME}</code> folder and files created by TripBite
                      </>
                    ) : (
                      <>
                        เข้าถึงเฉพาะโฟลเดอร์ <code className="font-mono text-xs text-[#0284C7]">{CONFIG.DRIVE_FOLDER_NAME}</code> และไฟล์ที่แอปสร้างขึ้นเองเท่านั้น
                      </>
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                <div className="text-sm text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">
                    {isEN ? 'Auto-provisioned database' : 'สร้างฐานข้อมูลอัตโนมัติ'}
                  </span>
                  <span className="mx-1.5 text-[#94A3B8]">·</span>
                  <span>
                    {isEN ? (
                      <>
                        Automatically sets up <code className="font-mono text-xs text-[#059669]">{CONFIG.SPREADSHEET_NAME}</code> (Trips & Logs tabs) and your Photos folder
                      </>
                    ) : (
                      <>
                        จัดเตรียม Google Sheets ชื่อ <code className="font-mono text-xs text-[#059669]">{CONFIG.SPREADSHEET_NAME}</code> (แท็บ Trips & Logs) และโฟลเดอร์ Photos ทันที
                      </>
                    )}
                  </span>
                </div>
              </div>
            </div>

            {notice && (
              <div
                role="alert"
                className="mt-5 rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#BE123C]"
              >
                {notice}
              </div>
            )}

            {!isOnline && (
              <div className="mt-5 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-3 text-sm text-[#C2410C]">
                {isEN
                  ? 'You are currently offline. Start in Offline Mode to save locally and sync to Google Drive later.'
                  : 'ขณะนี้คุณออฟไลน์อยู่ สามารถเริ่มใช้งานโหมดออฟไลน์เพื่อบันทึกข้อมูลไว้ในเครื่องก่อน แล้วซิงก์ขึ้น Google Drive ภายหลังได้'}
              </div>
            )}

            {/* ปุ่มหลักและปุ่มรอง */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <GoogleSignInButton
                onClick={onSignIn}
                loading={isSigningIn}
                disabled={!isOnline}
                label="Sign in with Google"
                className="w-full sm:w-auto min-w-[230px]"
              />
              <button
                type="button"
                onClick={onEnterDemoMode}
                className="min-h-[48px] px-5 rounded-xl bg-[#FF7A45] text-sm font-semibold text-white hover:bg-[#EA632E] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
              >
                <HardDrive className="w-4 h-4 text-white" />
                <span>{isEN ? 'Start in Offline Mode' : 'เริ่มใช้งานโหมดออฟไลน์'}</span>
              </button>
            </div>

            <p className="mt-4 text-xs text-[#64748B]">
              {isEN
                ? 'Start creating trips and logging offline right away — then connect Google Drive whenever you are ready to sync.'
                : 'เริ่มสร้างทริปและบันทึกข้อมูลเก็บในเครื่องได้ทันที แล้วเชื่อมต่อ Google Drive เพื่อซิงก์ภายหลังได้ทุกเมื่อ'}
            </p>
          </div>

          {/* คอลัมน์ขวา: ภาพ Editorial + สรุปโครงสร้างข้อมูล */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#0F172A] flex-1 min-h-[340px] sm:min-h-[420px] flex flex-col justify-end">
              {/* จัดเรียงภาพทั้ง 4 รูปเป็น 4 คอลัมน์แนวตั้งเต็มกรอบ */}
              <div className="absolute inset-0 grid grid-cols-4 gap-1 bg-[#0F172A]">
                {HERO_COLLAGE_PHOTOS.map((photo) => (
                  <div key={photo.src} className="relative w-full h-full overflow-hidden">
                    <img
                      src={photo.src}
                      alt={isEN ? photo.altEn : photo.altTh}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${photo.imgClass}`}
                    />
                  </div>
                ))}
              </div>

              {/* การไล่สีดำโปร่งแสงด้านล่างเพื่อให้ข้อความและไอคอนอ่านได้ชัดเจนบนทุกหน้าจอ */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/60 via-45% to-[#0F172A]/10 pointer-events-none" />

              <div className="relative z-10 p-6 sm:p-8 text-white">
                <p className="text-xs font-medium text-white/85">
                  {isEN ? 'Mindful Spend · Mindful Bite · Mindful Trip' : 'เบาใจ · เบากาย · เบาโลก'}
                </p>
                <h2 className="mt-1.5 text-xl sm:text-2xl font-semibold leading-snug drop-shadow-xs">
                  {isEN ? 'Log everything on one screen, one-handed' : 'บันทึกครบใน 1 หน้าจอ ด้วยมือเดียว'}
                </h2>
                <div className="mt-5 grid grid-cols-3 gap-4 border-t border-white/25 pt-4 text-xs">
                  <div className="flex flex-col gap-1">
                    <Wallet className="w-4 h-4 text-[#34D399]" />
                    <span className="font-semibold text-white">
                      {isEN ? 'Mindful Spend' : 'เบาใจ · คุมงบ'}
                    </span>
                    <span className="text-white/80">
                      {isEN ? 'Trip budgets & expenses' : 'ค่าใช้จ่าย & งบทริป'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Utensils className="w-4 h-4 text-[#FFA37A]" />
                    <span className="font-semibold text-white">
                      {isEN ? 'Mindful Bite' : 'เบากาย · โภชนาการ'}
                    </span>
                    <span className="text-white/80">
                      {isEN ? 'Daily calories & protein' : 'แคลอรี่ & โปรตีนรายวัน'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Leaf className="w-4 h-4 text-[#38BDF8]" />
                    <span className="font-semibold text-white">
                      {isEN ? 'Mindful Trip' : 'เบาโลก · เที่ยวรักษ์โลก'}
                    </span>
                    <span className="text-white/80">
                      {isEN ? 'GPS, photos & eco habits' : 'พิกัด ภาพ & ลดคาร์บอน'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between px-1 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-[#0EA5E9]" />
                {isEN
                  ? 'Stored directly in your own Google Drive & Sheets'
                  : 'จัดเก็บใน Google Drive & Google Sheets ของคุณเอง'}
              </span>
              <span className="font-mono">drive.file</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

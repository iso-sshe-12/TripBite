import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isEN } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF7A45]/30 bg-[#FFF3EE] text-[#C2410C] font-medium transition-colors hover:bg-[#FFE6DC] whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3 text-xs' : 'px-4 py-2.5 text-sm w-full'
        }`}
      >
        <Download className="w-4 h-4 shrink-0 text-[#FF7A45]" />
        <span>{isEN ? 'Install to Home Screen' : 'ติดตั้งแอปลงหน้าจอโฮม'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] font-medium transition-colors hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 min-h-[44px] ${
            compact ? 'px-3 text-xs' : 'px-4 py-2.5 text-sm w-full'
          }`}
        >
          <Share className="w-4 h-4 shrink-0 text-[#FF7A45]" />
          <span>{isEN ? 'Install on iPhone / iPad' : 'ติดตั้งบน iPhone / iPad'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl border border-[#E2E8F0]">
              <div className="flex items-center justify-between gap-4">
                <h3 id="ios-install-title" className="text-base font-semibold text-[#0F172A]">
                  {isEN ? 'Add TripBite to Home Screen' : 'เพิ่ม TripBite ลงหน้าจอโฮม'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
                  aria-label={isEN ? 'Close' : 'ปิดหน้าต่าง'}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#475569] leading-relaxed list-decimal list-inside">
                {isEN ? (
                  <>
                    <li>
                      Tap the <strong>Share</strong> button at the bottom bar of Safari.
                    </li>
                    <li>
                      Scroll down and select <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> to launch TripBite full-screen like a native app.
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบด้านล่างของเบราว์เซอร์ Safari
                    </li>
                    <li>
                      เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
                    </li>
                    <li>
                      แตะ <strong>เพิ่ม (Add)</strong> เพื่อเปิดใช้งานแบบเต็มจอเหมือนแอปจริง
                    </li>
                  </>
                )}
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors"
              >
                {isEN ? 'Got it' : 'เข้าใจแล้ว'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, X } from 'lucide-react';
import {
  COVER_PRESETS,
  DEFAULT_COVER_IMAGE,
  getCoverImageClass,
} from '../config/coverPresets';
import { useLanguage } from '../i18n/LanguageContext';
import { compressImageFile } from '../utils/imageCompressor';

interface CoverPickerModalProps {
  isOpen: boolean;
  currentCover: string;
  tripName?: string;
  onClose: () => void;
  onSelectCover: (coverUrl: string) => void;
}

export const CoverPickerModal: React.FC<CoverPickerModalProps> = ({
  isOpen,
  currentCover,
  tripName,
  onClose,
  onSelectCover,
}) => {
  const { isEN } = useLanguage();
  const [selectedUrl, setSelectedUrl] = useState(currentCover || DEFAULT_COVER_IMAGE);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedUrl(currentCover || DEFAULT_COVER_IMAGE);
      setError(null);
    }
  }, [isOpen, currentCover]);

  if (!isOpen) return null;

  const handleUploadCustom = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    setError(null);
    try {
      const result = await compressImageFile(file, 1280, 0.8);
      setSelectedUrl(result.dataUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEN
          ? 'Could not read this image'
          : 'ไม่สามารถอ่านรูปภาพนี้ได้'
      );
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirm = () => {
    onSelectCover(selectedUrl);
    onClose();
  };

  const isCustomImage = !COVER_PRESETS.some((p) => p.url === selectedUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cover-picker-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden">
        {/* ส่วนหัว */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between shrink-0">
          <div>
            <h2 id="cover-picker-title" className="text-base font-bold text-[#0F172A]">
              {isEN ? 'Choose Cover Photo' : 'เลือกภาพหน้าปก'}
            </h2>
            {tripName && (
              <p className="text-xs text-[#64748B] mt-0.5 truncate max-w-[260px]">
                {tripName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
            aria-label={isEN ? 'Close cover picker' : 'ปิดหน้าต่างเลือกภาพหน้าปก'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* เนื้อหา */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {/* ตัวอย่างหน้าปกแบบสด */}
          <div className="relative h-40 sm:h-44 w-full rounded-2xl overflow-hidden bg-[#0F172A] border border-[#E2E8F0]">
            <img
              src={selectedUrl}
              alt={isEN ? 'Cover preview' : 'ตัวอย่างภาพหน้าปก'}
              className={`w-full h-full transition-all duration-300 ${getCoverImageClass(selectedUrl)}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/80 via-[#0F172A]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <p className="text-[11px] font-medium text-white/80">
                {isEN ? 'Cover Preview' : 'ตัวอย่างภาพหน้าปก'}
              </p>
              <p className="text-base font-bold tracking-tight truncate">
                {tripName || (isEN ? 'TripBite — Your Travel Journal' : 'TripBite — บันทึกการเดินทางของคุณ')}
              </p>
            </div>
          </div>

          {/* แกลเลอรีภาพหน้าปกที่แนบไว้ทั้ง 4 ภาพ */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-semibold text-[#475569]">
                {isEN ? 'Your Cover Gallery' : 'ภาพหน้าปกของคุณ'}
              </p>
              {isCustomImage && (
                <span className="text-xs font-medium text-[#EA632E]">
                  {isEN ? 'Custom uploaded photo' : 'ใช้รูปที่อัปโหลดเอง'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {COVER_PRESETS.map((preset) => {
                const active = selectedUrl === preset.url;
                const label = isEN ? preset.labelEn : preset.label;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedUrl(preset.url)}
                    className={`group text-left rounded-2xl overflow-hidden border transition-all focus-visible:outline-2 focus-visible:outline-[#FF7A45] ${
                      active
                        ? 'border-[#FF7A45] ring-2 ring-[#FF7A45]/25 bg-[#FFF8F5]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-[#F1F5F9]">
                      <img
                        src={preset.url}
                        alt={label}
                        className={`w-full h-full ${preset.thumbClass}`}
                      />
                      {active && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#FF7A45] text-white flex items-center justify-center shadow-sm">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
                        </span>
                      )}
                    </div>
                    <div className="px-3 py-2">
                      <p
                        className={`text-xs font-semibold truncate ${
                          active ? 'text-[#EA632E]' : 'text-[#0F172A]'
                        }`}
                      >
                        {label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ปุ่มเลือกรูปอื่นจากเครื่อง */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadCustom}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCompressing}
              className="w-full min-h-[46px] px-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0EA5E9] hover:bg-[#F0F9FF] text-sm font-medium text-[#0F172A] transition-colors inline-flex items-center justify-center gap-2"
            >
              {isCompressing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#0EA5E9]" />
                  <span>{isEN ? 'Resizing image...' : 'กำลังย่อขนาดภาพ...'}</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-4 h-4 text-[#0EA5E9]" />
                  <span>{isEN ? 'Choose Another Photo from Device' : 'เลือกรูปภาพอื่นจากเครื่อง'}</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <p className="text-xs text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* ปุ่มยืนยัน */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#F1F5F9] bg-white flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            {isEN ? 'Cancel' : 'ยกเลิก'}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isCompressing}
            className="min-h-[44px] px-5 rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors disabled:opacity-60"
          >
            {isEN ? 'Use This Cover' : 'ใช้ภาพหน้าปกนี้'}
          </button>
        </div>
      </div>
    </div>
  );
};

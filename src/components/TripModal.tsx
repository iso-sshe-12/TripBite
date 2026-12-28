import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { COVER_PRESETS, DEFAULT_COVER_IMAGE } from '../config/coverPresets';
import { useLanguage } from '../i18n/LanguageContext';
import type { Trip } from '../services/storage/types';
import { generateId, getTodayYMD } from '../utils/formatters';
import { compressImageFile } from '../utils/imageCompressor';

interface TripModalProps {
  isOpen: boolean;
  editingTrip: Trip | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (trip: Trip, isEdit: boolean) => Promise<void>;
  onDelete?: (trip: Trip) => void;
}

export const TripModal: React.FC<TripModalProps> = ({
  isOpen,
  editingTrip,
  isSaving,
  onClose,
  onSave,
  onDelete,
}) => {
  const { isEN } = useLanguage();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(getTodayYMD());
  const [endDate, setEndDate] = useState(getTodayYMD());
  const [budget, setBudget] = useState('10000');
  const [coverImage, setCoverImage] = useState(DEFAULT_COVER_IMAGE);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (editingTrip) {
        setName(editingTrip.trip_name);
        setStartDate(editingTrip.start_date || getTodayYMD());
        setEndDate(editingTrip.end_date || getTodayYMD());
        setBudget(String(editingTrip.budget || 0));
        setCoverImage(editingTrip.cover_image || DEFAULT_COVER_IMAGE);
      } else {
        const today = getTodayYMD();
        const plus3 = new Date();
        plus3.setDate(plus3.getDate() + 3);
        const end = `${plus3.getFullYear()}-${String(plus3.getMonth() + 1).padStart(2, '0')}-${String(
          plus3.getDate()
        ).padStart(2, '0')}`;
        setName('');
        setStartDate(today);
        setEndDate(end);
        setBudget('10000');
        setCoverImage(DEFAULT_COVER_IMAGE);
      }
      setError(null);
    }
  }, [isOpen, editingTrip]);

  if (!isOpen) return null;

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file, 1280, 0.8);
      setCoverImage(compressed.dataUrl);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(isEN ? 'Please enter a trip name' : 'กรุณากรอกชื่อทริป');
      return;
    }

    const trip: Trip = {
      trip_id: editingTrip ? editingTrip.trip_id : generateId('trip'),
      trip_name: name.trim(),
      start_date: startDate,
      end_date: endDate,
      budget: Math.max(0, Number(budget) || 0),
      cover_image: coverImage || DEFAULT_COVER_IMAGE,
    };

    try {
      await onSave(trip, !!editingTrip);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEN
          ? 'Could not save trip'
          : 'ไม่สามารถบันทึกทริปได้'
      );
    }
  };

  const isCustomCover = !COVER_PRESETS.some((p) => p.url === coverImage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-modal-title"
    >
      <div className="w-full sm:max-w-md max-h-[92vh] rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between shrink-0">
          <h2 id="trip-modal-title" className="text-base font-bold text-[#0F172A]">
            {editingTrip
              ? isEN
                ? 'Edit Trip'
                : 'แก้ไขข้อมูลทริป'
              : isEN
              ? 'Create New Trip'
              : 'สร้างทริปใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
            aria-label={isEN ? 'Close' : 'ปิด'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6 space-y-4">
          <div>
            <label htmlFor="trip-name" className="block text-xs font-medium text-[#475569] mb-1.5">
              {isEN ? 'Trip Name *' : 'ชื่อทริป *'}
            </label>
            <input
              id="trip-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                isEN ? 'e.g. Chiang Mai Winter, Osaka 5 Days' : 'เช่น เชียงใหม่หน้าหนาว, โอซาก้า 5 วัน'
              }
              className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] px-3.5 text-sm text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="trip-start" className="block text-xs font-medium text-[#475569] mb-1.5">
                {isEN ? 'Start Date' : 'วันเริ่มต้น'}
              </label>
              <input
                id="trip-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] px-3 text-sm font-mono text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
              />
            </div>
            <div>
              <label htmlFor="trip-end" className="block text-xs font-medium text-[#475569] mb-1.5">
                {isEN ? 'End Date' : 'วันสิ้นสุด'}
              </label>
              <input
                id="trip-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] px-3 text-sm font-mono text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="trip-budget" className="block text-xs font-medium text-[#059669] mb-1.5">
              {isEN ? 'Trip Budget (THB)' : 'งบประมาณทริป (บาท)'}
            </label>
            <input
              id="trip-budget"
              type="number"
              inputMode="numeric"
              min="0"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-[#CBD5E1] px-3.5 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-2 focus:outline-[#10B981]"
            />
          </div>

          {/* เลือกภาพหน้าปกทริป */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#475569]">
                {isEN ? 'Trip Cover Photo' : 'ภาพหน้าปกทริป'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadCover}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isCompressing}
                className="text-xs font-medium text-[#0284C7] hover:underline inline-flex items-center gap-1"
              >
                {isCompressing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5" />
                )}
                <span>
                  {isCustomCover
                    ? isEN
                      ? 'Change Custom Photo'
                      : 'เปลี่ยนรูปจากเครื่อง'
                    : isEN
                    ? 'Choose from Device'
                    : 'เลือกรูปจากเครื่อง'}
                </span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {COVER_PRESETS.map((preset) => {
                const selected = coverImage === preset.url;
                const presetLabel = isEN ? preset.labelEn : preset.label;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCoverImage(preset.url)}
                    title={presetLabel}
                    className={`relative h-16 rounded-xl overflow-hidden border transition-all ${
                      selected
                        ? 'border-[#FF7A45] ring-2 ring-[#FF7A45]/30'
                        : 'border-[#E2E8F0] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={presetLabel}
                      className={`w-full h-full ${preset.thumbClass}`}
                    />
                    {selected && (
                      <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#FF7A45] text-white flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3" strokeWidth={2.6} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            {editingTrip && onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(editingTrip)}
                disabled={isSaving}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#FECDD3] text-sm font-medium text-[#E11D48] hover:bg-[#FFF1F2] inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isEN ? 'Delete Trip' : 'ลบทริป'}</span>
              </button>
            ) : (
              <div />
            )}

            <button
              type="submit"
              disabled={isSaving || isCompressing}
              className="min-h-[46px] px-6 rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E] transition-colors disabled:opacity-60"
            >
              {isSaving
                ? isEN
                  ? 'Saving...'
                  : 'กำลังบันทึก...'
                : editingTrip
                ? isEN
                  ? 'Save Changes'
                  : 'บันทึกการแก้ไข'
                : isEN
                ? 'Create Trip'
                : 'สร้างทริป'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

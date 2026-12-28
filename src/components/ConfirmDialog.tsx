import React from 'react';
import { AlertTriangle, CloudUpload, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void | Promise<void>;
}

interface ConfirmDialogProps {
  dialog: ConfirmDialogState | null;
  isBusy?: boolean;
  onClose: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  dialog,
  isBusy = false,
  onClose,
}) => {
  const { isEN } = useLanguage();

  if (!dialog || !dialog.isOpen) return null;

  const isDanger = dialog.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-[#E2E8F0]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                isDanger
                  ? 'bg-[#FFF1F2] text-[#E11D48]'
                  : 'bg-[#FFF3EE] text-[#FF7A45]'
              }`}
            >
              {isDanger ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CloudUpload className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="text-base font-semibold text-[#0F172A] leading-snug"
              >
                {dialog.title}
              </h3>
              <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                {dialog.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F1F5F9] disabled:opacity-40"
            aria-label={isEN ? 'Close' : 'ปิด'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {dialog.details && dialog.details.length > 0 && (
          <ul className="mt-4 space-y-1.5 rounded-2xl bg-[#F8FAFC] p-3.5 text-xs text-[#475569] border border-[#E2E8F0]">
            {dialog.details.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] bg-white text-sm font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {dialog.cancelLabel || (isEN ? 'Cancel' : 'ยกเลิก')}
          </button>
          <button
            type="button"
            onClick={dialog.onConfirm}
            disabled={isBusy}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-60 whitespace-nowrap ${
              isDanger
                ? 'bg-[#E11D48] hover:bg-[#BE123C]'
                : 'bg-[#FF7A45] hover:bg-[#EA632E]'
            }`}
          >
            {isBusy ? (isEN ? 'Processing...' : 'กำลังดำเนินการ...') : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

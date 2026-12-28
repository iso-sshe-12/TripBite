import React, { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { fetchDriveImageBlobUrl } from '../services/storage/googleDriveSheetsService';

interface MediaImageProps {
  src?: string;
  localFallback?: string;
  alt: string;
  accessToken?: string | null;
  className?: string;
  fallbackLabel?: string;
}

export const MediaImage: React.FC<MediaImageProps> = ({
  src,
  localFallback,
  alt,
  accessToken,
  className = '',
  fallbackLabel,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(localFallback || src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    setResolvedSrc(localFallback || src);
  }, [src, localFallback]);

  const handleImageError = async () => {
    // หากภาพอยู่ใน Google Drive ส่วนตัว ให้ลองดึงด้วย Bearer Token
    if (
      src &&
      src.includes('drive.google.com') &&
      accessToken &&
      resolvedSrc === src
    ) {
      const blobUrl = await fetchDriveImageBlobUrl(src, accessToken);
      if (blobUrl) {
        setResolvedSrc(blobUrl);
        return;
      }
    }
    setHasError(true);
  };

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] text-[#64748B] ${className}`}
        aria-label={alt}
      >
        <Camera className="w-5 h-5 opacity-65" />
        {fallbackLabel && (
          <span className="mt-1.5 text-[11px] font-medium px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={handleImageError}
      className={className}
      loading="lazy"
    />
  );
};

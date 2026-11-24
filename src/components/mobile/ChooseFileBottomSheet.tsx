import React, { useRef } from 'react';
import { MobileBottomSheet } from './MobileBottomSheet';
import { convertImagesToPDF } from '../../services/pdf/images';

interface ChooseFileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onFilesSelected: (files: File[]) => void;
  multiple?: boolean;
}

export const ChooseFileBottomSheet: React.FC<ChooseFileBottomSheetProps> = ({
  isOpen,
  onClose,
  onFilesSelected,
  multiple = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleNativeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      const selected = Array.from(fileList);
      onFilesSelected(selected);
      onClose();
    }
    // Reset so same file can be re-selected if needed
    e.target.value = '';
  };

  const handleCameraCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (fileList && fileList.length > 0) {
      const imageFiles = Array.from(fileList);
      try {
        // Convert captured photo to PDF on-device
        const pdfBytes = await convertImagesToPDF(imageFiles, {
          orientation: 'portrait',
          pageSize: 'a4',
          margin: 10,
        });
        const convertedFile = new File(
          [pdfBytes as unknown as BlobPart],
          `Camera_Scan_${Date.now()}.pdf`,
          { type: 'application/pdf' }
        );
        onFilesSelected([convertedFile]);
        onClose();
      } catch (err) {
        console.error('Failed to convert scanned image to PDF:', err);
      }
    }
    e.target.value = '';
  };

  return (
    <MobileBottomSheet isOpen={isOpen} onClose={onClose} title="Choose file">
      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        multiple={multiple}
        onChange={handleNativeFileChange}
        className="hidden"
        aria-hidden="true"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCameraCapture}
        className="hidden"
        aria-hidden="true"
      />

      <div className="rounded-xl bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline divide-y divide-light-outline dark:divide-dark-outline overflow-hidden shadow-sm">
        {/* 1. Files */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full min-h-[64px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md text-left active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
        >
          <div className="flex items-center gap-gutter-md">
            <div className="w-11 h-11 rounded-md bg-tile-blue text-tile-blue-fg flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                folder
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Files
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Browse PDFs saved on your phone
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[1.375rem] text-light-on-surface-subtle" aria-hidden="true">
            chevron_right
          </span>
        </button>

        {/* 2. Google Drive / Cloud */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full min-h-[64px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md text-left active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
        >
          <div className="flex items-center gap-gutter-md">
            <div className="w-11 h-11 rounded-md bg-tile-green text-tile-green-fg flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                add_to_drive
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Google Drive
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Import a file from Drive or Cloud
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[1.375rem] text-light-on-surface-subtle" aria-hidden="true">
            chevron_right
          </span>
        </button>

        {/* 3. Scan with camera */}
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          className="w-full min-h-[64px] px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md text-left active:bg-light-surface-raised dark:active:bg-dark-surface-raised transition-colors"
        >
          <div className="flex items-center gap-gutter-md">
            <div className="w-11 h-11 rounded-md bg-tile-orange text-tile-orange-fg flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                photo_camera
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Scan with camera
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Snap documents into a PDF
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[1.375rem] text-light-on-surface-subtle" aria-hidden="true">
            chevron_right
          </span>
        </button>
      </div>
    </MobileBottomSheet>
  );
};

import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import CameraCapture from '@/Components/CameraCapture';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';

interface PhotoFieldProps {
  /** The chosen file, or null when the operator has not attached one. */
  value: File | null;
  onChange: (file: File | null) => void;
}

/**
 * The optional attendance photo: either a camera capture or a picked file.
 *
 * The camera dialog is owned here rather than by the page, so a page that
 * has no photo field carries no camera state at all.
 */
export default function PhotoField({ value, onChange }: PhotoFieldProps) {
  const [cameraOpen, setCameraOpen] = useState(false);

  return (
    <div className="space-y-1.5">
      <Label htmlFor="attendance-photo">Photo</Label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button type="button" variant="secondary" onClick={() => setCameraOpen(true)} className="shrink-0">
          <IconMapper name="Camera" size={16} className="mr-2" />
          Take photo
        </Button>
        <input
          id="attendance-photo"
          type="file"
          accept="image/*"
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
          className="w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-coin-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-coin-900 dark:text-gray-300 dark:file:bg-coin-900/30 dark:file:text-coin-200"
        />
      </div>
      {value ? (
        <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
          <IconMapper name="Paperclip" size={14} />
          {value.name}
          <button
            type="button"
            onClick={() => onChange(null)}
            className="ml-1 underline hover:text-gray-700 dark:hover:text-gray-200"
          >
            Remove
          </button>
        </p>
      ) : null}

      <Dialog open={cameraOpen} onOpenChange={setCameraOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Capture photo</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <CameraCapture
              onCapture={(file) => {
                onChange(file);
                setCameraOpen(false);
              }}
            />
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}

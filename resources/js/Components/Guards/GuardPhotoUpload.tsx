import type { ChangeEvent, RefObject } from 'react';
import IconMapper from '@/Components/IconMapper';

interface GuardPhotoUploadProps {
  preview: string | null;
  error?: string;
  inputRef: RefObject<HTMLInputElement>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}

export default function GuardPhotoUpload({ preview, error, inputRef, onChange, onRemove }: GuardPhotoUploadProps) {
  return (
    <div className="flex flex-col items-center sm:items-start gap-4 mb-4">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Guard Photo</label>
      <div className="flex items-center gap-4">
        <div className="relative">
          {preview ? (
            <div className="relative group">
              <img
                src={preview}
                alt="Guard preview"
                className="w-24 h-24 sm:w-32 sm:h-32 rounded-full object-cover border-2 border-gray-300 dark:border-gray-600"
              />
              <button
                type="button"
                onClick={onRemove}
                className="absolute -top-1 -right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors touch-target-min"
                title="Remove photo"
              >
                <IconMapper name="X" size={14} />
              </button>
            </div>
          ) : (
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gray-200 dark:bg-gray-700 border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center">
              <IconMapper name="User" size={32} className="text-gray-400 dark:text-gray-500" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input ref={inputRef} type="file" accept="image/*" onChange={onChange} className="hidden" id="photo-upload" />
          <label
            htmlFor="photo-upload"
            className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-200 cursor-pointer transition-colors touch-target-min"
          >
            <IconMapper name="Upload" size={16} />
            <span>{preview ? 'Change Photo' : 'Upload Photo'}</span>
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400">Max 5MB, JPG/PNG</p>
          {error && <p className="text-red-600 text-xs">{error}</p>}
        </div>
      </div>
    </div>
  );
}

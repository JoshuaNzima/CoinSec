import React from 'react';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';

/**
 * The channel grid the import dialog uses to pick individual channels.
 *
 * Channels are numbered from 1 on the device itself, in `cameras.nvr_channel`
 * and in `NvrDeviceController::importCameras`, so the grid is one-based and the
 * "all" action is the same range the controller falls back to.
 */
interface ImportChannelPickerProps {
  channelCount: number;
  selected: number[];
  onToggle: (channel: number) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
}

export function ImportChannelPicker({
  channelCount,
  selected,
  onToggle,
  onSelectAll,
  onSelectNone,
}: ImportChannelPickerProps) {
  const channels = Array.from({ length: Math.max(channelCount, 0) }, (_, index) => index + 1);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <Label>Select Channels</Label>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={onSelectAll}>
            All
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onSelectNone}>
            None
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-8 gap-2 max-h-[200px] overflow-y-auto p-2 border border-gray-200 dark:border-gray-800 rounded-lg">
        {channels.map((channel) => {
          const isSelected = selected.includes(channel);

          return (
            <button
              key={channel}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(channel)}
              className={`p-2 text-xs font-medium rounded transition-colors ${
                isSelected
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {channel}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{selected.length} channels selected</p>
    </div>
  );
}

export default ImportChannelPicker;

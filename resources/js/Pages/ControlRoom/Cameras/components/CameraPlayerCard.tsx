import React, { useEffect, useRef } from 'react';
import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { useDetachedCamera } from '@/Hooks/useDetachedCamera';
import type { CameraDetail } from '../cameraTypes';

/**
 * The live view of one camera: its stream, its pop-out and its two badges.
 *
 * `Show.tsx` held this inline together with the alerts panel and the recordings
 * table, and reached into the page's window for HLS through an untyped cast,
 * then passed that value to two untyped calls. The constructor is described
 * here instead, so the browser global is checked once and the two calls are
 * typed - the same behaviour, without the cast.
 */

/** The part of hls.js this panel uses. */
interface HlsInstance {
  loadSource(source: string): void;
  attachMedia(media: HTMLVideoElement): void;
}

/** The constructor hls.js publishes on `window` when it is loaded. */
interface HlsConstructor {
  isSupported(): boolean;
  new (): HlsInstance;
}

/** `window.Hls`, when the page has loaded hls.js. */
function hlsConstructor(): HlsConstructor | undefined {
  return (window as unknown as { Hls?: HlsConstructor }).Hls;
}

interface CameraPlayerCardProps {
  camera: CameraDetail;
}

export function CameraPlayerCard({ camera }: CameraPlayerCardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { detachCamera, isDetached } = useDetachedCamera();
  const isPoppedOut = isDetached(camera.id);
  const isOnline = camera.status === 'online';
  const streamUrl = camera.stream_url;

  useEffect(() => {
    if (!isOnline || !streamUrl || !videoRef.current) return;

    const video = videoRef.current;
    const Hls = hlsConstructor();

    if (Hls && Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      return;
    }

    // Safari plays the playlist natively, with no library involved.
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
    }
  }, [isOnline, streamUrl]);

  const handleDetach = () => {
    detachCamera({
      id: camera.id,
      name: camera.name,
      stream_url: camera.stream_url,
      status: camera.status ?? undefined,
    });
  };

  return (
    <Card>
      <CardContent className="p-0">
        <div className="aspect-video bg-gray-100 dark:bg-gray-900/40 rounded-lg overflow-hidden">
          {isOnline ? (
            <video ref={videoRef} className="w-full h-full" controls playsInline />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
              Camera Offline
            </div>
          )}
        </div>

        {isOnline && (
          <div className="p-4 flex flex-wrap justify-between items-center gap-3">
            <Button
              variant={isPoppedOut ? 'default' : 'outline'}
              onClick={handleDetach}
              title={isPoppedOut ? 'Already popped out' : 'Pop out to a new window'}
            >
              <IconMapper name="ExternalLink" size={14} className="mr-1" />
              {isPoppedOut ? 'Popped Out' : 'Pop Out'}
            </Button>

            <div className="flex items-center gap-2">
              <Badge variant="outline">{String(camera.type ?? '').toUpperCase()}</Badge>
              {camera.recording_enabled && (
                <Badge variant="outline">{camera.retention_days} Days Retention</Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CameraPlayerCard;

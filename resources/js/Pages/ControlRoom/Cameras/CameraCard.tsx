import React from 'react';
import { router } from '@inertiajs/react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import CameraStatusBadge from './components/CameraStatusBadge';
import { useDetachedCamera } from '@/Hooks/useDetachedCamera';
import { cameraRoutes } from './cameraRoutes';
import type { CameraRow } from '../types';
import { assetUrl } from '@/utils/assetUrl';

/**
 * One camera as a card in the grid.
 *
 * Its status badge and its "View" target come from the cluster's shared modules
 * now: the badge from `CameraStatusBadge` (this file carried the fourth copy of
 * the status colour map) and the route from `cameraRoutes`, which resolves the
 * name through `safeRoute` rather than calling the global route helper.
 */
interface CameraCardProps {
  camera: CameraRow;
}

const CameraCard: React.FC<CameraCardProps> = ({ camera }) => {
  const { detachCamera, isDetached } = useDetachedCamera();
  const isPoppedOut = isDetached(camera.id);

  const handleClick = () => {
    router.visit(cameraRoutes.show(camera.id));
  };

  const handleDetach = (event: React.MouseEvent) => {
    event.stopPropagation();
    detachCamera({
      id: camera.id,
      name: camera.name,
      stream_url: camera.stream_url,
      status: camera.status ?? undefined,
    });
  };

  return (
    <Card className="cursor-pointer transition-transform hover:scale-[1.02] group" onClick={handleClick}>
      <div className="relative">
        <div className="aspect-video bg-gray-100 dark:bg-gray-900/40 rounded-t-lg overflow-hidden">
          {camera.status === 'online' && camera.stream_url ? (
            <img
              src={`${camera.stream_url}/thumbnail`}
              alt={camera.name ? `Preview for ${camera.name}` : 'Camera preview'}
              className="w-full h-full object-cover"
              onError={(event) => {
                const image = event.currentTarget;
                image.onerror = null;
                image.src = assetUrl('images/camera-offline.jpg');
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400 dark:text-gray-500">
              Camera Offline
            </div>
          )}
        </div>

        <CameraStatusBadge status={camera.status} className="absolute top-2 right-2" />

        {camera.status === 'online' && (
          <Button
            variant="secondary"
            size="sm"
            className={`absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity ${
              isPoppedOut ? 'bg-green-600 text-white' : ''
            }`}
            onClick={handleDetach}
            title={isPoppedOut ? 'Already in a pop-out window' : 'Pop out to a new window'}
          >
            <IconMapper name="ExternalLink" size={12} className="mr-1" />
            {isPoppedOut ? 'Popped Out' : 'Pop Out'}
          </Button>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-medium text-gray-900 dark:text-gray-100">{camera.name}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">{camera.site?.name ?? '-'}</p>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-gray-500 dark:text-gray-400">{camera.type ?? '-'}</span>
          <span className="text-gray-500 dark:text-gray-400">{camera.location ?? '-'}</span>
        </div>
      </div>
    </Card>
  );
};

export default CameraCard;

import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { ZoneSiteGeo } from '../../types';

type SiteDetailsSite = Omit<ZoneSiteGeo, 'latitude' | 'longitude'> & {
  latitude: number | null;
  longitude: number | null;
};

interface SiteDetailsDialogProps {
  site: SiteDetailsSite | null;
  onClose: () => void;
  onFocus: (latitude: number, longitude: number) => void;
  onOpenInGoogleMaps: (latitude: number, longitude: number) => void;
  onCopyCoordinates: (latitude: number, longitude: number) => void | Promise<void>;
}

export default function SiteDetailsDialog({
  site,
  onClose,
  onFocus,
  onOpenInGoogleMaps,
  onCopyCoordinates,
}: SiteDetailsDialogProps) {
  const hasCoordinates = site !== null && site.latitude !== null && site.longitude !== null;

  return (
    <Dialog
      open={site !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{site?.name || 'Site details'}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-3">
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <div>Status: {site?.status || 'unknown'}</div>
            <div>
              Location:{' '}
              {site && site.latitude !== null && site.longitude !== null
                ? `${site.latitude.toFixed(6)}, ${site.longitude.toFixed(6)}`
                : 'GPS not set'}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!site || site.latitude === null || site.longitude === null) return;
                onFocus(site.latitude, site.longitude);
                onClose();
              }}
              disabled={!hasCoordinates}
            >
              Focus on map
            </Button>
            <Button
              type="button"
              className="bg-coin-700 hover:bg-coin-600 text-white"
              onClick={() => {
                if (!site || site.latitude === null || site.longitude === null) return;
                onOpenInGoogleMaps(site.latitude, site.longitude);
              }}
              disabled={!hasCoordinates}
            >
              Open in Google Maps
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!site || site.latitude === null || site.longitude === null) return;
                void onCopyCoordinates(site.latitude, site.longitude);
              }}
              disabled={!hasCoordinates}
            >
              Copy coords
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

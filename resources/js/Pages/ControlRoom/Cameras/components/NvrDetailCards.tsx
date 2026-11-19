import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import NvrStatusBadge from './NvrStatusBadge';
import { channelSummary, publicUrlLabel, timestampLabel } from '../cameraDisplay';
import type { NvrDeviceDetail } from '../cameraTypes';

/**
 * The three panels beside an NVR's channel list.
 *
 * They were the top half of `NvrShow.tsx`: one card for the device's status,
 * one for how to reach it, one for where it stands - each written inline, so
 * the page's fetch-and-render job was spread across 285 lines of card markup.
 * They share the page's single device value rather than each taking the fields
 * they happen to read, so the panel set stays one unit to reason about.
 */
interface NvrDetailProps {
  nvr: NvrDeviceDetail;
}

/** Device status, last contact and channel count. */
export function NvrStatusCard({ nvr }: NvrDetailProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Device Status</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 mb-4">
          <NvrStatusBadge status={nvr.status} withIcon />
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-gray-500 dark:text-gray-400">Last Online</span>
            <span className="text-gray-900 dark:text-gray-100">{timestampLabel(nvr.last_online_at)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-500 dark:text-gray-400">Last Sync</span>
            <span className="text-gray-900 dark:text-gray-100">{timestampLabel(nvr.last_sync_at)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-gray-500 dark:text-gray-400">Active Cameras</span>
            <span className="text-gray-900 dark:text-gray-100">
              {channelSummary(nvr.active_channels, nvr.channel_count)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** How the device is reached: public URL, local address, username. */
export function NvrConnectionCard({ nvr }: NvrDetailProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Connection Details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div>
          <div className="text-gray-500 dark:text-gray-400">Public URL</div>
          <div className="font-mono text-xs mt-1 break-all">{publicUrlLabel(nvr)}</div>
        </div>
        {nvr.local_ip && (
          <div>
            <div className="text-gray-500 dark:text-gray-400">Local Network</div>
            <div className="font-mono text-xs mt-1">
              {nvr.local_ip}
              {nvr.local_port ? `:${nvr.local_port}` : ''}
            </div>
          </div>
        )}
        {nvr.username && (
          <div>
            <div className="text-gray-500 dark:text-gray-400">Username</div>
            <div className="mt-1">{nvr.username}</div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Where the device stands, and whatever the installer noted about it. */
export function NvrSiteCard({ nvr }: NvrDetailProps) {
  if (!nvr.site && !nvr.notes) return null;

  return (
    <>
      {nvr.site && (
        <Card>
          <CardHeader>
            <CardTitle>Site Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <div className="text-gray-500 dark:text-gray-400">Site Name</div>
              <div className="mt-1">{nvr.site.name}</div>
            </div>
            {nvr.site.client && (
              <div>
                <div className="text-gray-500 dark:text-gray-400">Client</div>
                <div className="mt-1">{nvr.site.client.name}</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {nvr.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-700 dark:text-gray-300">{nvr.notes}</p>
          </CardContent>
        </Card>
      )}
    </>
  );
}

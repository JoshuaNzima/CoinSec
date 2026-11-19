import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { cameraRoutes } from '../cameraRoutes';
import { recordingDurationLabel, statusLabel, timestampLabel } from '../cameraDisplay';
import type { CameraRecordingRow } from '../cameraTypes';

/**
 * The camera's most recent clips.
 *
 * `CameraController::show` sends the ten latest, so this panel is a window on
 * the feed rather than a paginated archive - the paged endpoint
 * (`cameras.recordings.index`) exists but no surface consumes it yet, and
 * inventing a second list here would duplicate it.
 *
 * A download navigates rather than fetching: the endpoint answers with the
 * file itself, so the browser has to own the request.
 */
interface CameraRecordingsTableProps {
  recordings: CameraRecordingRow[];
}

export function CameraRecordingsTable({ recordings }: CameraRecordingsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Recordings</CardTitle>
      </CardHeader>
      <CardContent>
        {recordings.length === 0 ? (
          <p className="py-4 text-sm text-gray-500 dark:text-gray-400">
            No recordings for this camera yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>{''}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recordings.map((recording) => (
                  <TableRow key={recording.id}>
                    <TableCell>{timestampLabel(recording.start_time)}</TableCell>
                    <TableCell>{statusLabel(recording.type)}</TableCell>
                    <TableCell>{recordingDurationLabel(recording.start_time, recording.end_time)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          window.location.href = cameraRoutes.downloadRecording(recording.id);
                        }}
                      >
                        Download
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default CameraRecordingsTable;

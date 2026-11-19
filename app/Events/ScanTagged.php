<?php

namespace App\Events;

use App\Models\ScanTag;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ScanTagged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $scanTag;

    public function __construct(ScanTag $scanTag)
    {
        $this->scanTag = $scanTag;
    }

    public function broadcastOn(): array
    {
        // Control-room private channel
        return [new PrivateChannel('control-room')];
    }

    public function broadcastWith(): array
    {
        return [
            'scan_tag' => [
                'id' => $this->scanTag->id,
                'tags' => $this->scanTag->tags,
                'created_at' => $this->scanTag->created_at?->toIso8601String(),
                'checkpoint_scan_id' => $this->scanTag->checkpoint_scan_id,

                // Enough of the grouping columns for the live view to place a
                // pushed scan under the right site without a refetch.
                'client_site_id' => $this->scanTag->client_site_id,
                'site_name' => $this->scanTag->display_site_name,
                'scan_origin' => $this->scanTag->scan_origin,
                'scanned_at' => $this->scanTag->display_scanned_at?->toIso8601String(),
            ]
        ];
    }
}

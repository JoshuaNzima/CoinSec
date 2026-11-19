<?php

namespace App\Http\Resources;

use App\Models\ClientContract;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One client contract, in the shape the client portal renders.
 *
 * This is the single source of truth for a contract's wire format: the
 * dashboard ribbon and the "My Contract" index page both read it, so a field
 * added here reaches every screen that shows a contract without a second
 * hand-written mapping drifting out of sync.
 *
 * `days_remaining` and `expiry_color` are derived, not columns - they are
 * computed on the model and exposed so the frontend never repeats the
 * expiry maths.
 *
 * @mixin ClientContract
 */
class ClientContractResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'status' => $this->status,
            'file_path' => $this->contract_file_path,
            'sent_at' => $this->sent_at?->toISOString(),
            'signed_at' => $this->signed_at?->toISOString(),
            'signed_by_name' => $this->signed_by_name,
            'signed_via' => $this->signed_via,
            'decision' => $this->decision,
            'reminded_at' => $this->reminded_at?->toISOString(),
            'hard_copy_confirmed_at' => $this->hard_copy_confirmed_at?->toISOString(),
            'has_signed_pdf' => (bool) $this->signed_pdf_path,
            'signature_required' => $this->isPendingDecision(),
            'expires_at' => $this->expires_at?->toISOString(),
            'days_remaining' => $this->daysRemaining(),
            'expiry_color' => $this->expiryColor(),
            'auto_renew' => $this->shouldAutoRenew(),
            'term_years' => $this->getTermYears(),
            'terminated_at' => $this->terminated_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

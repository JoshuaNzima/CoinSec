<?php

namespace App\Services;

use App\Events\ExpenseApproved;
use App\Models\Expense;
use Illuminate\Support\Facades\Auth;

class RequisitionApprovalService
{
    // Shared source of truth for approval stage values (Phase 8.4)
    public const STAGE_ADMIN_PENDING = 'admin_pending';
    public const STAGE_ASSET_PENDING = 'asset_pending';
    public const STAGE_COMPLETE = 'complete';
    public const STAGE_REJECTED = 'rejected';

    /**
     * Advance an expense through its approval stages.
     *
     * @return array{success: bool, message: string, errors?: bool}
     */
    public function approve(Expense $expense): array
    {
        $stage = $expense->approval_stage ?? self::STAGE_ADMIN_PENDING;

        if ($stage === self::STAGE_ADMIN_PENDING) {
            $expense->update([
                'admin_approved_by' => Auth::id(),
                'admin_approved_at' => now(),
                'approval_stage' => self::STAGE_ASSET_PENDING,
                'status' => 'pending',
            ]);

            return ['success' => true, 'message' => 'Requisition forwarded to Assets Manager for approval.'];
        }

        if ($stage === self::STAGE_ASSET_PENDING) {
            $expense->update([
                'asset_approved_by' => Auth::id(),
                'asset_approved_at' => now(),
                'approval_stage' => self::STAGE_COMPLETE,
                'status' => 'approved',
            ]);

            // Side-effects (e.g. petty-cash ledger sync for cash expenses) are
            // handled by listeners wired to ExpenseApproved, so every approval
            // path converges on one implementation (see §3.4).
            ExpenseApproved::dispatch($expense, Auth::id());

            return ['success' => true, 'message' => 'Requisition approved.'];
        }

        return ['success' => false, 'message' => 'Invalid approval stage.', 'errors' => true];
    }

    /**
     * Reject an expense and record the reason.
     */
    public function reject(Expense $expense, ?string $reason = null): void
    {
        $reason = (string) ($reason ?? '');
        $expense->update([
            'status' => 'rejected',
            'approval_stage' => self::STAGE_REJECTED,
            'rejected_by' => Auth::id(),
            'rejected_at' => now(),
            'rejection_reason' => $reason,
            'notes' => ($expense->notes ? $expense->notes . "\n" : '') . (strlen($reason) ? ("Rejected: " . $reason) : 'Rejected'),
        ]);
    }

    /**
     * Reset a rejected expense back to the admin pending stage.
     */
    public function resubmit(Expense $expense): void
    {
        $expense->update([
            'status' => 'pending',
            'approval_stage' => self::STAGE_ADMIN_PENDING,
            'admin_approved_by' => null,
            'admin_approved_at' => null,
            'asset_approved_by' => null,
            'asset_approved_at' => null,
            'rejected_by' => null,
            'rejected_at' => null,
            'rejection_reason' => null,
        ]);
    }
}

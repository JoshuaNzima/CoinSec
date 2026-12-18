<?php

namespace App\AI\Tools;

use App\Models\ChatSession;
use App\Models\User;
use App\Notifications\ChatTransferRequest;
use Illuminate\Support\Facades\Auth;
use LaravelAIAgent\Attributes\AsAITool;

class EscalateToHumanAgentTool
{
    #[AsAITool('Escalate the current chat to a human support agent (transfer the session)')]
    public function escalate(
        string $reason = 'User requested human assistance',
        ?string $conversation_id = null
    ): array {
        $userId = Auth::id();

        if ($userId === null) {
            return [
                'ok' => false,
                'reason' => 'Not authenticated. Cannot escalate to human agent.',
            ];
        }

        // Widget payload may use different parameter casing/naming depending on client/widget version.
        // Prefer the tool argument, then common request keys, then the authenticated session.
        $conversationId = $conversation_id
            ?: \request()->input('conversation_id')
            ?: \request()->input('conversationId')
            ?: \request()->input('session_id')
            ?: \request()->input('sessionId');

        $conversationId = $conversationId ?: \request()->session()->getId();
        $session = ChatSession::firstOrNew(['session_id' => $conversationId]);

        if ($session->exists && $session->user_id && (int) $session->user_id !== $userId) {
            return [
                'ok' => false,
                'reason' => 'This conversation does not belong to the current user.',
            ];
        }

        if ($session->isPendingTransfer() || $session->isTransferred()) {
            return [
                'ok' => true,
                'transferred' => false,
                'session_id' => $session->session_id,
                'message' => 'Human agent transfer is already in progress',
            ];
        }

        $session->fill([
            'user_id' => $userId,
            'context' => $session->context ?: 'general',
            'status' => ChatSession::STATUS_PENDING_TRANSFER,
            'transferred_to' => null,
            'transferred_at' => null,
        ])->save();

        $handoffMarkerId = $session->messages()->max('id') ?? 0;
        $session->update([
            'metadata' => array_merge($session->metadata ?? [], [
                'handoff_marker_id' => $handoffMarkerId,
                'transfer_reason' => $reason,
            ]),
        ]);

        // Notify super_admin/admin/control_room_operator users
        $agents = User::whereHas('roles', function ($q) {
            $q->whereIn('name', ['super_admin', 'control_room_operator', 'admin']);
        })->get();

        foreach ($agents as $agent) {
            $agent->notify(new ChatTransferRequest($session, $reason));
        }

        return [
            'ok' => true,
            'transferred' => false,
            'session_id' => $session->session_id,
            'message' => 'Human agent transfer requested',
        ];
    }
}

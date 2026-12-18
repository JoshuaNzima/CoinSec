<?php

namespace App\Services;

use App\Models\ChatSession;
use Illuminate\Support\Facades\DB;
use LaravelAIAgent\Memory\DatabaseMemory;

class AssistantConversationMemory
{
    public function remember(ChatSession $session, string $role, string $content): void
    {
        (new DatabaseMemory)
            ->forAgent('app')
            ->remember($session->session_id, [
                'role' => $role,
                'content' => $content,
            ]);

        $this->assignOwner($session->session_id, (int) $session->user_id);
    }

    public function assignOwner(string $conversationId, int $userId): void
    {
        DB::table('agent_conversations')
            ->where('id', $conversationId)
            ->update(['user_id' => $userId]);
    }
}

<?php

namespace App\Http\Middleware;

use App\Models\ChatMessage;
use App\Models\ChatSession;
use App\Services\AssistantConversationMemory;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use LaravelAIAgent\Http\SSEHelper;
use Symfony\Component\HttpFoundation\Response;

class AssistantSupportMiddleware
{
    public function __construct(private readonly AssistantConversationMemory $conversationMemory) {}

    public function handle(Request $request, Closure $next): Response
    {
        config(['ai-agent.memory.driver' => 'database']);

        if ($request->routeIs('ai-agent.app.conversations')) {
            return $this->conversations();
        }

        if ($request->routeIs('ai-agent.app.history', 'ai-agent.app.clear')) {
            $session = $this->authorizeConversation($request);

            if ($request->routeIs('ai-agent.app.clear')
                && $session
                && in_array($session->status, [ChatSession::STATUS_PENDING_TRANSFER, ChatSession::STATUS_TRANSFERRED], true)
            ) {
                return response()->json([
                    'success' => false,
                    'error' => 'An active support conversation cannot be cleared.',
                ], 409);
            }

            return $next($request);
        }

        if (! $request->routeIs('ai-agent.app.chat', 'ai-agent.app.chat-stream', 'ai-agent.app-assistant.chat')) {
            return $next($request);
        }

        $validated = $request->validate([
            'message' => 'required|string|max:5000',
            'conversation_id' => 'nullable|string|max:100',
        ]);

        $conversationId = $validated['conversation_id'] ?: $request->session()->getId();
        $request->merge(['conversation_id' => $conversationId]);
        $userId = (int) Auth::id();
        $session = $this->findOrCreateSession($conversationId, $userId);

        if (in_array($session->status, [ChatSession::STATUS_PENDING_TRANSFER, ChatSession::STATUS_TRANSFERRED], true)) {
            $message = $session->isTransferred()
                ? 'Your message has been delivered to your support agent.'
                : 'Your message has been added to the support queue. An agent will reply here.';

            ChatMessage::createMessage($session, ChatMessage::SENDER_USER, $validated['message'], $userId);
            $this->conversationMemory->remember($session, 'user', $validated['message']);
            ChatMessage::createMessage($session, ChatMessage::SENDER_ASSISTANT, $message);
            $this->conversationMemory->remember($session, 'assistant', $message);
            $session->touch();

            return $this->chatResponse($request, $message, $conversationId, $session->status);
        }

        if (in_array($session->status, [ChatSession::STATUS_RESOLVED, ChatSession::STATUS_CLOSED], true)) {
            return $this->chatResponse(
                $request,
                'This support conversation is closed. Start a new conversation to continue.',
                $conversationId,
                $session->status,
            );
        }

        abort_unless($session->status === ChatSession::STATUS_ACTIVE, 409, 'This conversation is not active.');

        ChatMessage::createMessage($session, ChatMessage::SENDER_USER, $validated['message'], $userId);
        $session->touch();

        $response = $next($request);

        if ($response instanceof JsonResponse && $response->isSuccessful()) {
            $payload = $response->getData(true);
            if (is_string($payload['response'] ?? null)) {
                ChatMessage::createMessage($session, ChatMessage::SENDER_ASSISTANT, $payload['response']);
            }
        }

        $this->conversationMemory->assignOwner($conversationId, $userId);

        return $response;
    }

    private function findOrCreateSession(string $conversationId, int $userId): ChatSession
    {
        $agentConversation = DB::table('agent_conversations')->where('id', $conversationId)->first();
        if ($agentConversation && $agentConversation->user_id && (int) $agentConversation->user_id !== $userId) {
            abort(404);
        }

        $session = ChatSession::firstOrCreate(
            ['session_id' => $conversationId],
            [
                'user_id' => $userId,
                'status' => ChatSession::STATUS_ACTIVE,
                'context' => 'general',
            ],
        );

        if ($session->user_id && (int) $session->user_id !== $userId) {
            abort(404);
        }

        if (! $session->user_id) {
            $session->update(['user_id' => $userId]);
        }

        if ($agentConversation && ! $agentConversation->user_id) {
            $this->conversationMemory->assignOwner($conversationId, $userId);
        }

        return $session;
    }

    private function authorizeConversation(Request $request): ?ChatSession
    {
        $conversationId = $request->input(
            'conversation_id',
            $request->query('conversation_id', $request->session()->getId()),
        );
        $userId = (int) Auth::id();
        $session = ChatSession::where('session_id', $conversationId)->first();

        if ($session && (int) $session->user_id !== $userId) {
            abort(404);
        }

        $agentConversation = DB::table('agent_conversations')->where('id', $conversationId)->first();
        if ($agentConversation && $agentConversation->user_id && (int) $agentConversation->user_id !== $userId) {
            abort(404);
        }

        if ($agentConversation && ! $agentConversation->user_id) {
            if (! $session) {
                abort(404);
            }
            $this->conversationMemory->assignOwner($conversationId, $userId);
        }

        return $session;
    }

    private function conversations(): JsonResponse
    {
        $conversationIds = ChatSession::where('user_id', Auth::id())->pluck('session_id');
        if ($conversationIds->isEmpty()) {
            return response()->json(['success' => true, 'conversations' => []]);
        }

        $conversations = DB::table('agent_conversations')
            ->where('agent_name', 'app')
            ->whereIn('id', $conversationIds)
            ->orderByDesc('updated_at')
            ->get()
            ->map(static function (object $conversation): array {
                $firstMessage = DB::table('agent_messages')
                    ->where('conversation_id', $conversation->id)
                    ->where('role', 'user')
                    ->orderBy('id')
                    ->value('content');

                return [
                    'id' => $conversation->id,
                    'title' => $firstMessage ? mb_substr($firstMessage, 0, 60) : 'New conversation',
                    'updated_at' => $conversation->updated_at,
                ];
            });

        return response()->json(['success' => true, 'conversations' => $conversations]);
    }

    private function chatResponse(Request $request, string $message, string $conversationId, string $status): Response
    {
        if ($request->routeIs('ai-agent.app.chat-stream')) {
            return response()->stream(static function () use ($message): void {
                SSEHelper::send('done', ['content' => $message]);
            }, 200, SSEHelper::headers());
        }

        return response()->json([
            'success' => true,
            'response' => $message,
            'conversation_id' => $conversationId,
            'handoff_status' => $status,
        ]);
    }
}

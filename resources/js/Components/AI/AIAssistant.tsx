import React from 'react';
import { usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

type Props = {
  context?: string;
  className?: string;
  showHelpLink?: boolean;
  userRole?: string;
};

interface AssistantPageProps extends PageProps {
  auth: PageProps['auth'] & {
    user_role?: string;
  };
}

type AssistantWidgetElement = HTMLElement & {
  conversationId?: string;
  isSending?: boolean;
  loadHistoryFromServer?: () => Promise<void>;
};

const WIDGET_SCRIPT_SRC = safeRoute('ai-agent.widget.asset');

let widgetScriptPromise: Promise<void> | null = null;

function loadWidgetScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }

  if (window.customElements?.get('ai-agent-chat')) {
    return Promise.resolve();
  }

  if (widgetScriptPromise) {
    return widgetScriptPromise;
  }

  widgetScriptPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${WIDGET_SCRIPT_SRC}"]`);

    const handleLoad = () => resolve();
    const handleError = () => reject(new Error('Failed to load AI assistant widget'));

    if (existingScript) {
      if (window.customElements?.get('ai-agent-chat')) {
        resolve();
        return;
      }

      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = WIDGET_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    document.head.appendChild(script);
  }).catch((error) => {
    widgetScriptPromise = null;
    throw error;
  });

  return widgetScriptPromise;
}

export default function AIAssistant({ className = '' }: Props) {
  const { props } = usePage<AssistantPageProps>();
  const role = props.auth?.user?.roles?.[0] ?? props.auth?.user_role ?? 'user';
  const widgetRef = React.useRef<AssistantWidgetElement | null>(null);
  const lastSupportMessageIds = React.useRef<Record<string, number>>({});
  const [widgetReady, setWidgetReady] = React.useState(false);
  const [widgetError, setWidgetError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;

    loadWidgetScript()
      .then(() => {
        if (mounted) setWidgetReady(true);
      })
      .catch((error: unknown) => {
        if (mounted) {
          setWidgetError(error instanceof Error ? error.message : 'Failed to load AI assistant');
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!widgetReady) return;

    let active = true;
    const pollSupport = async () => {
      const widget = widgetRef.current;
      const conversationId = widget?.conversationId;
      if (!widget || !conversationId || widget.isSending) return;

      const response = await fetch(safeRoute('agent.chats.conversation', conversationId), {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });

      if (response.status === 404) return;
      if (!response.ok) {
        throw new Error(`Failed to refresh support conversation (${response.status})`);
      }

      const data: { success: boolean; status: string; latest_message_id: number } = await response.json();
      if (!active) return;
      if (!data.success) {
        throw new Error('Failed to refresh support conversation');
      }

      const previousMessageId = lastSupportMessageIds.current[conversationId] ?? 0;
      lastSupportMessageIds.current[conversationId] = data.latest_message_id;

      if (data.status !== 'active' && data.latest_message_id > previousMessageId) {
        await widget.loadHistoryFromServer?.();
      }
    };

    const refresh = () => {
      pollSupport().catch((error: unknown) => {
        if (active) console.error('Failed to refresh support conversation:', error);
      });
    };

    refresh();
    const interval = window.setInterval(refresh, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [widgetReady]);

  const endpoint = safeRoute('ai-agent.app.chat');
  const historyEndpoint = safeRoute('ai-agent.app.history');

  return (
    <div className={`fixed bottom-6 right-6 z-50 ${className}`}>
      {!widgetError ? (
        widgetReady ? (
          <ai-agent-chat
            ref={widgetRef}
            persist-messages=""
            endpoint={endpoint}
            history-endpoint={historyEndpoint}
            title="AI Assistant"
            subtitle=""
            placeholder="Type your question..."
            lang="en"
            primary-color="#dc2626"
            position="bottom-right"
            button-icon="💬"
            button-size="56px"
            data-user-role={role}
          ></ai-agent-chat>
        ) : (
          <div className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-700 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
            Loading AI assistant...
          </div>
        )
      ) : (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-lg dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          AI assistant failed to load.
        </div>
      )}
    </div>
  );
}

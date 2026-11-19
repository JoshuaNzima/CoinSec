import IconMapper from '@/Components/IconMapper';

export type AiProvider = {
  id: number;
  provider: string;
  enabled: boolean;
  api_key: string | null;
  model: string;
  base_url: string;
  max_tokens: number;
  temperature: string;
  description: string;
  free_tier: boolean;
  free_models: string[];
};

type ProviderSettingsGridProps = {
  providers: AiProvider[];
  editingProvider: string | null;
  setEditingProvider: (provider: string | null) => void;
  loading: Record<string, boolean>;
  testing: string | null;
  getFormData: (provider: AiProvider) => Partial<AiProvider>;
  updateForm: (provider: string, data: Partial<AiProvider>) => void;
  enableProvider: (provider: AiProvider) => void;
  disableProvider: (provider: AiProvider) => void;
  testProvider: (provider: AiProvider) => void;
  saveProvider: (provider: AiProvider) => void;
  providerLabels: Record<string, string>;
  providerColors: Record<string, string>;
};

export default function ProviderSettingsGrid({
  providers,
  editingProvider,
  setEditingProvider,
  loading,
  testing,
  getFormData,
  updateForm,
  enableProvider,
  disableProvider,
  testProvider,
  saveProvider,
  providerLabels,
  providerColors,
}: ProviderSettingsGridProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      {providers.map((provider: AiProvider) => {
        const isEditing = editingProvider === provider.provider;
        const isLoading = loading[provider.provider];
        const formData = getFormData(provider);

        return (
          <div
            key={provider.provider}
            className={`bg-white dark:bg-gray-800 rounded-xl shadow border transition-all ${
              provider.enabled
                ? 'border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-200 dark:ring-emerald-800'
                : 'border-gray-200 dark:border-gray-700'
            }`}
          >
            <div className="p-4 sm:p-5 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 sm:p-2.5 rounded-lg ${providerColors[provider.provider] || 'bg-gray-600'} text-white`}
                  >
                    <IconMapper name="Bot" size={20} />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {providerLabels[provider.provider]}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {provider.free_tier && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          Free Tier
                        </span>
                      )}
                      {provider.enabled && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                          Active
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!provider.enabled ? (
                    <button
                      onClick={() => enableProvider(provider)}
                      disabled={loading[`enable_${provider.provider}`]}
                      className="px-3 py-1.5 text-xs sm:text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {loading[`enable_${provider.provider}`] ? 'Enabling...' : 'Enable'}
                    </button>
                  ) : (
                    <button
                      onClick={() => disableProvider(provider)}
                      disabled={loading[`disable_${provider.provider}`]}
                      className="px-3 py-1.5 text-xs sm:text-sm rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-60"
                    >
                      Disable
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-xs sm:text-sm text-gray-600 dark:text-gray-400">{provider.description}</p>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">API Key</label>
                <input
                  type="password"
                  placeholder="Enter API key..."
                  value={formData.api_key || ''}
                  onChange={(e) => updateForm(provider.provider, { api_key: e.target.value })}
                  className="mt-1 block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">Model</label>
                {provider.free_models && provider.free_models.length > 0 ? (
                  <select
                    value={formData.model || provider.model}
                    onChange={(e) => updateForm(provider.provider, { model: e.target.value })}
                    className="mt-1 block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 text-sm"
                  >
                    {provider.free_models.map((model: string) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formData.model || provider.model}
                    onChange={(e) => updateForm(provider.provider, { model: e.target.value })}
                    className="mt-1 block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 text-sm font-mono"
                  />
                )}
              </div>

              {isEditing && (
                <>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                      Base URL
                    </label>
                    <input
                      type="text"
                      value={formData.base_url || provider.base_url}
                      onChange={(e) => updateForm(provider.provider, { base_url: e.target.value })}
                      className="mt-1 block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 text-sm font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                        Max Tokens
                      </label>
                      <input
                        type="number"
                        value={formData.max_tokens || provider.max_tokens}
                        onChange={(e) => updateForm(provider.provider, { max_tokens: parseInt(e.target.value) })}
                        className="mt-1 block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                        Temperature
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="2"
                        value={formData.temperature || provider.temperature}
                        onChange={(e) => updateForm(provider.provider, { temperature: e.target.value })}
                        className="mt-1 block w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setEditingProvider(isEditing ? null : provider.provider)}
                  className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                >
                  {isEditing ? 'Hide advanced' : 'Advanced settings'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => testProvider(provider)}
                    disabled={testing === provider.provider || !formData.api_key}
                    className="flex-1 sm:flex-none px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-60"
                  >
                    {testing === provider.provider ? 'Testing...' : 'Test Connection'}
                  </button>

                  <button
                    onClick={() => saveProvider(provider)}
                    disabled={isLoading}
                    className="flex-1 sm:flex-none px-4 py-1.5 text-xs sm:text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isLoading ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

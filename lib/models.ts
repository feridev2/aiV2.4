// Daftar model. Model Arlen memakai id "arlen:<model>". Kalau namanya sama dengan model lama, ditambah "v2" supaya tidak bentrok.
export const ARLEN_BASE_URL = 'https://api.arlen.web.id/v1';
export const ARLEN_MODELS = [
  'agnes-2.5-flash', 'claude-haiku-5-5-free', 'deepseek-v4-flash', 'deepseek-v4.1-flash', 'deepseek-v4.1-flash-free',
  'ergo-1.0', 'gemini-3.8-flash', 'glm-5.3-flash', 'glm-5.3-flash-free', 'gpt-6-luna', 'gpt-6-luna-free', 'gpt-6.2-sol',
  'hy3-free', 'kimi-k2.6', 'kimi-k3', 'muse-spark-1.3', 'qwen3.8-flash-free', 'unlimited-ai', 'unlimited-anon', 'viper-2-axiom',
];
const CLASH = new Set(['deepseek-v4.1-flash', 'deepseek-v4.1-flash-free', 'glm-5.3-flash', 'glm-5.3-flash-free']);
export const arlenName = (m: string) => (CLASH.has(m) ? `${m} v2` : m);
export const BASE_PROVIDERS: { id: string; name: string; model: string }[] = [
  { id: 'groq', name: 'GPT-OSS 20B', model: 'openai/gpt-oss-20b' },
  { id: 'glm', name: 'GLM Flash', model: 'glm-5.3-flash' },
  { id: 'mistral', name: 'Mistral Medium', model: 'mistral-medium' },
  { id: 'deepseek', name: 'DeepSeek Flash', model: 'deepseek-v4.1-flash' },
  { id: 'savant', name: 'SubQ Savant', model: 'subq-savant-1.4' },
  { id: 'freeai', name: 'Free AI', model: 'kilo-auto' },
];
export const PROVIDERS = [...BASE_PROVIDERS, ...ARLEN_MODELS.map(m => ({ id: `arlen:${m}`, name: arlenName(m), model: 'Arlen' }))];

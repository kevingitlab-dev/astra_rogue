import type { OutcomeTier, ResourceKey, StatKey } from '../types/game';

export type AiProvider = 'gemini' | 'ollama';

const PROVIDER_KEY = 'astra-rogue-ai-provider';
const GEMINI_KEY_SESSION = 'astra-rogue-gemini-key';
const GEMINI_KEY_LOCAL = 'astra-rogue-gemini-key-persist';
const OLLAMA_URL_KEY = 'astra-rogue-ollama-url';
const OLLAMA_MODEL_KEY = 'astra-rogue-ollama-model';
const REMEMBER_KEY = 'astra-rogue-remember-key';

const hasSession = () => typeof sessionStorage !== 'undefined';
const hasLocal = () => typeof localStorage !== 'undefined';

function safeGet(store: Storage | null, key: string): string {
  if (!store) return '';
  try { return store.getItem(key) ?? ''; } catch { return ''; }
}
function safeSet(store: Storage | null, key: string, value: string): void {
  if (!store) return;
  try { store.setItem(key, value); } catch { /* 私密模式 */ }
}
function safeRemove(store: Storage | null, key: string): void {
  if (!store) return;
  try { store.removeItem(key); } catch { /* 私密模式 */ }
}

export interface AiSettings {
  provider: AiProvider;
  geminiKey: string;
  rememberKey: boolean;
  ollamaUrl: string;
  ollamaModel: string;
}

export function loadAiSettings(): AiSettings {
  const session = hasSession() ? sessionStorage : null;
  const local = hasLocal() ? localStorage : null;
  const rememberKey = safeGet(local, REMEMBER_KEY) === '1';
  const geminiKey = safeGet(session, GEMINI_KEY_SESSION) || (rememberKey ? safeGet(local, GEMINI_KEY_LOCAL) : '');
  return {
    provider: (safeGet(local, PROVIDER_KEY) as AiProvider) || 'gemini',
    geminiKey,
    rememberKey,
    ollamaUrl: safeGet(local, OLLAMA_URL_KEY) || 'http://localhost:11434/v1/chat/completions',
    ollamaModel: safeGet(local, OLLAMA_MODEL_KEY) || 'llama3.1'
  };
}

export function saveAiSettings(settings: AiSettings): void {
  const session = hasSession() ? sessionStorage : null;
  const local = hasLocal() ? localStorage : null;
  safeSet(local, PROVIDER_KEY, settings.provider);
  safeSet(local, OLLAMA_URL_KEY, settings.ollamaUrl.trim());
  safeSet(local, OLLAMA_MODEL_KEY, settings.ollamaModel.trim());

  const key = settings.geminiKey.trim();
  safeSet(session, GEMINI_KEY_SESSION, key);
  if (settings.rememberKey) {
    safeSet(local, GEMINI_KEY_LOCAL, key);
    safeSet(local, REMEMBER_KEY, '1');
  } else {
    safeRemove(local, GEMINI_KEY_LOCAL);
    safeSet(local, REMEMBER_KEY, '0');
  }
}

export const OLLAMA_CORS_COMMAND = 'OLLAMA_ORIGINS="*" ollama serve';
export const OLLAMA_CORS_COMMAND_STRICT = '$env:OLLAMA_ORIGINS="http://localhost:5173"; ollama serve';

export interface OllamaTestResult {
  ok: boolean;
  message: string;
  corsHint: boolean;
}

/** Ollama 測試連線（GET /api/tags 風格的輕量探測）。 */
export async function testOllamaConnection(baseUrl: string): Promise<OllamaTestResult> {
  try {
    const root = baseUrl.replace(/\/v1\/chat\/completions\/?$/, '');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${root}/api/tags`, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { ok: false, message: `Ollama 回應 HTTP ${res.status}。請確認服務已啟動且模型已 pull。`, corsHint: false };
    }
    const data = await res.json() as { models?: Array<{ name: string }> };
    const names = (data.models ?? []).map(m => m.name);
    return {
      ok: true,
      message: names.length > 0 ? `連線成功！可用模型：${names.slice(0, 6).join('、')}` : '連線成功，但尚未 pull 任何模型（ollama pull llama3.1）。',
      corsHint: false
    };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      corsHint: true,
      message: isAbort
        ? '連線逾時（5 秒）。若 Ollama 已啟動，極可能是 CORS 阻擋：請以 OLLAMA_ORIGINS="*" 啟動（見下方一鍵複製指令）。'
        : '無法連線到 Ollama。請確認服務已啟動；若瀏覽器主控台出現 CORS 錯誤，請設定 OLLAMA_ORIGINS 環境變數後重新啟動 Ollama。'
    };
  }
}

export interface AiEventVerdict {
  tier: OutcomeTier;
  text: string;
  resourceDelta: Partial<Record<ResourceKey, number>>;
  statDelta: Partial<Record<StatKey, number>>;
}

export type AiResult =
  | { ok: true; verdict: AiEventVerdict }
  | { ok: false; message: string };

function clampNum(min: number, max: number, v: number): number {
  if (typeof v !== 'number' || Number.isNaN(v) || !Number.isFinite(v)) return 0;
  return Math.min(max, Math.max(min, Math.round(v)));
}

export function clampResourceDelta(delta: Partial<Record<ResourceKey, unknown>> | undefined): Partial<Record<ResourceKey, number>> {
  const src = delta ?? {};
  return {
    CASH: clampNum(-80, 150, Number(src.CASH ?? 0)),
    HP: clampNum(-30, 25, Number(src.HP ?? 0)),
    SAN: clampNum(-30, 25, Number(src.SAN ?? 0)),
    REP: clampNum(-20, 25, Number(src.REP ?? 0))
  };
}

export function clampStatDelta(delta: Partial<Record<StatKey, unknown>> | undefined): Partial<Record<StatKey, number>> {
  const src = delta ?? {};
  const out: Partial<Record<StatKey, number>> = {};
  for (const key of ['DEC', 'FIN', 'SOC', 'WIL', 'LUK'] as StatKey[]) {
    const raw = src[key];
    if (raw !== undefined) out[key] = clampNum(-5, 5, Number(raw));
  }
  return out;
}

const VALID_TIERS: OutcomeTier[] = ['CRIT', 'SUCCESS', 'PARTIAL', 'FAIL'];

export function parseAndClampVerdict(rawText: string): AiEventVerdict | null {
  // 從可能夾雜的文字中抽出第一個 JSON 物件
  const match = rawText.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const obj = JSON.parse(match[0]) as Record<string, unknown>;
    const tierRaw = String(obj.tier ?? '').toUpperCase() as OutcomeTier;
    const tier = VALID_TIERS.includes(tierRaw) ? tierRaw : 'FAIL';
    const text = typeof obj.text === 'string' && obj.text.trim().length > 0
      ? obj.text.trim().slice(0, 300)
      : '行動落下後，命運沒有給出明確的回應。';
    return {
      tier,
      text,
      resourceDelta: clampResourceDelta(obj.resourceDelta as Partial<Record<ResourceKey, unknown>>),
      statDelta: clampStatDelta(obj.statDelta as Partial<Record<StatKey, unknown>>)
    };
  } catch {
    return null;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 1024, responseMimeType: 'application/json' }
    })
  }, 15000);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}${body ? `：${body.slice(0, 160)}` : ''}`);
  }
  const data = await res.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('') ?? '';
  if (!text) throw new Error('Gemini 回應為空。');
  return text;
}

async function callOllama(prompt: string, settings: AiSettings): Promise<string> {
  const res = await fetchWithTimeout(settings.ollamaUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: settings.ollamaModel,
      messages: [{ role: 'user', content: prompt }],
      stream: false,
      temperature: 0.9,
      format: 'json'
    })
  }, 15000);
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const data = await res.json() as { choices?: Array<{ message?: { content?: string } }>; message?: { content?: string } };
  const text = data.choices?.[0]?.message?.content ?? data.message?.content ?? '';
  if (!text) throw new Error('Ollama 回應為空。');
  return text;
}

/** 呼叫 AI 裁判單一破格行動；任何失敗都降級回傳錯誤訊息，絕不卡死。 */
export async function adjudicateEvent(prompt: string, settings: AiSettings): Promise<AiResult> {
  try {
    const raw = settings.provider === 'gemini'
      ? await callGemini(prompt, settings.geminiKey)
      : await callOllama(prompt, settings);
    const verdict = parseAndClampVerdict(raw);
    if (!verdict) return { ok: false, message: 'AI 回應無法解析為安全 JSON，已降級回本地劇本。' };
    return { ok: true, verdict };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    const msg = isAbort
      ? 'AI 連線逾時（15 秒），已降級回本地劇本。'
      : `AI 連線異常：${err instanceof Error ? err.message : String(err)}。已降級回本地劇本。`;
    return { ok: false, message: msg };
  }
}

/** 呼叫 AI 生成人生後記（純文字，不要求 JSON）。 */
export async function generateAfterword(prompt: string, settings: AiSettings): Promise<AiResult & { text?: string }> {
  try {
    const raw = settings.provider === 'gemini'
      ? await callGemini(prompt, settings.geminiKey)
      : await callOllama(prompt, settings);
    const text = raw.trim().slice(0, 1200);
    if (!text) return { ok: false, message: 'AI 回應為空。' };
    return { ok: true, verdict: { tier: 'SUCCESS', text, resourceDelta: {}, statDelta: {} }, text };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    const msg = isAbort ? 'AI 連線逾時（15 秒）。' : `AI 連線異常：${err instanceof Error ? err.message : String(err)}。`;
    return { ok: false, message: msg };
  }
}

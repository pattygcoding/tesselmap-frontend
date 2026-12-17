import type {
  BaseMapId,
  CanonicalMapDocument,
  LegendCategory,
  UsHistoryEraId,
} from '@/lib/contract/mapContract';
import { t, type MessageKey } from '@/i18n';
import { getApiBaseUrl } from '@/lib/apiBase';

export { getApiBaseUrl } from '@/lib/apiBase';

export type CoverageScope = 'countries' | 'all_regions';

export interface AiBackendStatus {
  configured: boolean;
  model: string;
  modelVersion: string;
  defaultWebSearch: boolean;
  defaultThinking: boolean;
}

export type AiDenialReason = 'plan_required' | 'credits_exhausted';

/**
 * Paid-plan gate answered by `GET /api/ai/entitlement`. `allowed` is false for signed-out
 * sessions only because the component derives that state separately; the server never returns
 * an entitlement payload without a verified token.
 */
export interface AiEntitlement {
  allowed: boolean;
  tier: 'free' | 'pro' | 'admin';
  planId: 'free' | 'pro_monthly' | 'credits_400' | 'credits_700' | 'admin';
  creditsBalance: number;
  unlimitedAi: boolean;
  reason: AiDenialReason | null;
}

export interface AiCountryChecklistItem {
  iso3: string;
  name: string;
  isSovereign: boolean;
  status: 'pending' | 'done';
  categoryId?: string;
  categoryLabel?: string;
  color?: string;
  note?: string | null;
}

export interface AiMapPlan {
  title: string;
  subtitle: string | null;
  caveat: string | null;
  confidence: 'high' | 'medium' | 'low';
  legend: LegendCategory[];
}

export type MapStreamEvent =
  | {
      type: 'init';
      model: string;
      modelVersion: string;
      scope: CoverageScope;
      total: number;
      countries: Array<{ iso3: string; name: string; isSovereign: boolean }>;
      webSearchEnabled: boolean;
    }
  | {
      type: 'status';
      phase: 'planning' | 'searching' | 'researching' | 'verifying';
      message: string;
      /** en.json key for the rendered copy; `message` remains the server-side fallback. */
      messageKey?: string;
      messageParams?: Record<string, string | number>;
      completed: number;
      total: number;
      searchQuery?: string;
    }
  | {
      type: 'plan';
      plan: AiMapPlan;
      completed: number;
      total: number;
    }
  | {
      type: 'country';
      iso3: string;
      name: string;
      categoryId: string;
      categoryLabel: string;
      color: string;
      note: string | null;
      completed: number;
      total: number;
    }
  | {
      type: 'complete';
      document: CanonicalMapDocument;
      completed: number;
      total: number;
      durationMs: number;
    }
  | {
      type: 'error';
      code: string;
      message: string;
      messageKey?: string;
      messageParams?: Record<string, string | number>;
    };

export async function fetchAiStatus(): Promise<AiBackendStatus> {
  const res = await fetch(`${getApiBaseUrl()}/api/ai/status`);
  if (!res.ok) {
    throw new Error(t('ai.stream.statusFailed', { status: res.status }));
  }
  return (await res.json()) as AiBackendStatus;
}

/** Reads the signed-in account's AI gate; never reserves a credit or starts a run. */
export async function fetchAiEntitlement(idToken: string): Promise<AiEntitlement> {
  const res = await fetch(`${getApiBaseUrl()}/api/ai/entitlement`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) {
    throw new Error(t('ai.stream.entitlementFailed', { status: res.status }));
  }
  return (await res.json()) as AiEntitlement;
}

export function parseSseFrame(frame: string): MapStreamEvent | null {
  const lines = frame.split('\n');
  const dataLines: string[] = [];
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  if (dataLines.length === 0) return null;
  try {
    return JSON.parse(dataLines.join('\n')) as MapStreamEvent;
  } catch {
    return null;
  }
}

export async function streamAiMapGeneration(params: {
  prompt: string;
  idToken: string;
  baseMap: BaseMapId;
  /** US history map only: which era's states the run populates. */
  usHistoryEra?: UsHistoryEraId | null;
  scope: CoverageScope;
  includeUsStates: boolean;
  includeUsTerritories: boolean;
  includeCanadaProvinces: boolean;
  includeUkNations: boolean;
  includeAustraliaStates: boolean;
  enableWebSearch: boolean;
  enableThinking: boolean;
  signal?: AbortSignal;
  onEvent: (event: MapStreamEvent) => void;
}): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/api/ai/generate-map/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      prompt: params.prompt,
      baseMap: params.baseMap,
      ...(params.usHistoryEra ? { usHistoryEra: params.usHistoryEra } : {}),
      scope: params.scope,
      includeUsStates: params.includeUsStates,
      includeUsTerritories: params.includeUsTerritories,
      includeCanadaProvinces: params.includeCanadaProvinces,
      includeUkNations: params.includeUkNations,
      includeAustraliaStates: params.includeAustraliaStates,
      enableWebSearch: params.enableWebSearch,
      enableThinking: params.enableThinking,
    }),
    signal: params.signal,
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    let message = t('ai.stream.requestFailed', { status: res.status });
    try {
      const parsed = JSON.parse(bodyText) as {
        message?: string | string[];
        messageKey?: string;
        messageParams?: Record<string, string | number>;
      };
      if (parsed.messageKey) {
        message = t(parsed.messageKey as MessageKey, parsed.messageParams);
      } else if (typeof parsed.message === 'string') {
        message = parsed.message;
      } else if (Array.isArray(parsed.message)) {
        message = parsed.message.join('; ');
      }
    } catch {
      if (bodyText) message = bodyText.slice(0, 220);
    }
    throw new Error(message);
  }

  if (!res.body) {
    throw new Error(t('ai.stream.noBody'));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

    let sep = buffer.indexOf('\n\n');
    while (sep !== -1) {
      const frame = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      const ev = parseSseFrame(frame);
      if (ev) params.onEvent(ev);
      sep = buffer.indexOf('\n\n');
    }
  }

  if (buffer.trim()) {
    const ev = parseSseFrame(buffer);
    if (ev) params.onEvent(ev);
  }
}

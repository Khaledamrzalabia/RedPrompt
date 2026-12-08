import type { CoreStateMessage } from "@redprompt/contracts";

export type PlayerState = CoreStateMessage["payload"];

export interface LevelSummary {
  id: string;
  title: string;
  zone: string;
  difficulty: string;
  status: "locked" | "unlocked" | "in_progress" | "completed";
  keys_found: number;
  total_keys: number;
  /** Labs that must be completed first (empty when open from the start). */
  requires?: Array<{ id: string; title: string }>;
  /** Total keys across all labs needed before this one opens (0 = none). */
  keys_required?: number;
  keys?: Array<{ id: string; kind: "flag" | "event"; title: string; found: boolean }>;
  has_brief?: boolean;
  hint_costs?: number[];
}

export interface StartLabResult {
  instance_id: string;
  host: string;
  status: string;
  access_ticket: string;
}

export interface SubmitKeyResult {
  accepted: boolean;
  reason?: string;
  points?: number;
}

export interface RevealHintResult {
  text: string;
  cost: number;
  alreadyRevealed: boolean;
}

export interface InboxMessage {
  id: string;
  from: string;
  to: string[];
  subject: string;
  body: string;
  chapter?: number;
  read?: boolean;
  createdAt: string;
}

export class CoreApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = globalThis.fetch.bind(globalThis)
  ) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "content-type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error((data as { error?: string; reason?: string }).error ?? (data as { reason?: string }).reason ?? `HTTP ${res.status}`);
    }
    return data as T;
  }

  async login(username: string, password: string): Promise<{ user: { id: string; username: string; role: string } }> {
    return this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  }

  async register(username: string, email: string, password: string): Promise<{ user: { id: string; username: string; role: string } }> {
    return this.request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    });
  }

  async logout(): Promise<void> {
    await this.request("/api/auth/logout", { method: "POST", body: "{}" });
  }

  async me(): Promise<{ user: { id: string; username: string }; state: PlayerState }> {
    return this.request("/api/me");
  }

  async listLevels(): Promise<LevelSummary[]> {
    const res = await this.request<{ levels: LevelSummary[] }>("/api/levels");
    return res.levels;
  }

  async getBrief(labId: string): Promise<string> {
    const res = await this.request<{ brief: string }>(`/api/levels/${encodeURIComponent(labId)}/brief`);
    return res.brief;
  }

  async startLab(labId: string): Promise<StartLabResult> {
    return this.request(`/api/levels/${encodeURIComponent(labId)}/start`, {
      method: "POST",
      body: "{}",
    });
  }

  async submitKey(labId: string, keyId: string, flag: string): Promise<SubmitKeyResult> {
    return this.request("/api/keys/submit", {
      method: "POST",
      body: JSON.stringify({ lab_id: labId, key_id: keyId, flag }),
    });
  }

  async revealHint(labId: string, hintNo: number): Promise<RevealHintResult> {
    return this.request(`/api/hints/${encodeURIComponent(labId)}/reveal`, {
      method: "POST",
      body: JSON.stringify({ hint_no: hintNo }),
    });
  }

  async getInbox(): Promise<InboxMessage[]> {
    const res = await this.request<{ messages: InboxMessage[] }>("/api/inbox");
    return res.messages;
  }

  async markInboxRead(messageId: string): Promise<void> {
    await this.request(`/api/inbox/${encodeURIComponent(messageId)}/read`, { method: "POST", body: "{}" });
  }
}

import { URL } from "node:url";

export interface BotVisitOptions {
  targetUrl: string;
  allowedHosts: string[];
  cookies?: Array<{ name: string; value: string; domain: string }>;
  timeoutMs?: number;
}

export interface BotVisitResult {
  visitedUrl: string;
  status: number;
  blockedRequests: string[];
  executedScripts: string[];
  outboundRequests: string[];
}

export interface BrowserRunner {
  visit(options: BotVisitOptions): Promise<BotVisitResult>;
}

/**
 * Enforces strict origin-lock: victim bots may only talk to hosts inside
 * their assigned lab-<instance> network (never Core, never external internet).
 */
export function isAllowedBotHost(urlStr: string, allowedHosts: string[]): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return allowedHosts.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export class VictimBot {
  constructor(private readonly runner: BrowserRunner) {}

  async runVisit(options: BotVisitOptions): Promise<BotVisitResult> {
    if (!isAllowedBotHost(options.targetUrl, options.allowedHosts)) {
      throw new Error(`Blocked targetUrl outside lab network: ${options.targetUrl}`);
    }
    return this.runner.visit({
      ...options,
      timeoutMs: options.timeoutMs ?? 8000,
    });
  }
}

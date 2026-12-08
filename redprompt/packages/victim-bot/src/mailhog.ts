export interface MailMessage {
  id: string;
  from: string;
  to: string[];
  subject: string;
  body: string;
  createdAt: string;
}

export class MailHogClient {
  constructor(private readonly baseUrl = process.env.MAILHOG_URL ?? "http://mailhog:8025") {}

  async listMessages(limit = 50): Promise<MailMessage[]> {
    const res = await fetch(`${this.baseUrl}/api/v2/messages?limit=${limit}`);
    if (!res.ok) {
      throw new Error(`MailHog error: HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      items?: Array<{
        ID: string;
        Created: string;
        Content: {
          Headers?: { Subject?: string[]; From?: string[]; To?: string[] };
          Body?: string;
        };
      }>;
    };

    return (data.items ?? []).map((item) => ({
      id: item.ID,
      from: item.Content.Headers?.From?.[0] ?? "",
      to: item.Content.Headers?.To ?? [],
      subject: item.Content.Headers?.Subject?.[0] ?? "",
      body: item.Content.Body ?? "",
      createdAt: item.Created,
    }));
  }

  async deleteAll(): Promise<void> {
    await fetch(`${this.baseUrl}/api/v1/messages`, { method: "DELETE" });
  }
}

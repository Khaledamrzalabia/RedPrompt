import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";
import {
  getStoryMessage,
  messagesForLabCompleted,
  messagesForRegister,
  type StoryMessageDef,
} from "../story/messages.js";

/** A delivered inbox message, resolved against the story catalog, for the API. */
export interface InboxMessageView {
  id: string;
  from: string;
  to: string[];
  subject: string;
  body: string;
  chapter: number;
  read: boolean;
  createdAt: string;
}

/**
 * Drives the story feed: delivers messages to a player's inbox when their account
 * is created (the opening) and when they complete a lab. Delivery is idempotent, so
 * re-emitted events never duplicate a message. After delivering, it nudges the
 * player's live state so the client refetches the inbox.
 */
export class StoryModule {
  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {
    bus.on("user.registered", async ({ userId }) => {
      await this.deliver(userId, messagesForRegister());
    });
    bus.on("lab.completed", async ({ userId, labId }) => {
      await this.deliver(userId, messagesForLabCompleted(labId));
    });
  }

  private async deliver(userId: string, defs: StoryMessageDef[]): Promise<void> {
    let anyNew = false;
    for (const def of defs) {
      const isNew = await this.store.deliverInboxMessage(userId, def.id);
      if (isNew) anyNew = true;
    }
    // A state push makes the client refetch the inbox and update the unread badge.
    if (anyNew) await this.bus.emit("state.changed", { userId });
  }

  async listInbox(userId: string): Promise<InboxMessageView[]> {
    const records = await this.store.listInbox(userId);
    const views: InboxMessageView[] = [];
    for (const r of records) {
      const def = getStoryMessage(r.message_id);
      if (!def) continue; // message retired from the catalog
      views.push({
        id: def.id,
        from: def.from,
        to: ["tommy"],
        subject: def.subject,
        body: def.body,
        chapter: def.chapter,
        read: r.read_at !== null,
        createdAt: (r.delivered_at instanceof Date ? r.delivered_at : new Date(r.delivered_at)).toISOString(),
      });
    }
    return views;
  }

  async markRead(userId: string, messageId: string): Promise<void> {
    await this.store.markInboxRead(userId, messageId);
  }
}

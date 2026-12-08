import crypto from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore, UserRecord, UserRole } from "../store/types.js";

export const SESSION_COOKIE_NAME = "rp_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export class AuthModule {
  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {}

  async register(input: {
    username: string;
    email: string;
    password: string;
    role?: UserRole;
  }): Promise<{ user: Omit<UserRecord, "password_hash">; token: string }> {
    const existingUser = await this.store.findUserByUsername(input.username);
    if (existingUser) throw new Error("Username already taken");
    const existingEmail = await this.store.findUserByEmail(input.email);
    if (existingEmail) throw new Error("Email already registered");

    const password_hash = await hash(input.password, {
      algorithm: 2, // Argon2id
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const user = await this.store.createUser({
      id: crypto.randomUUID(),
      username: input.username,
      email: input.email,
      password_hash,
      role: input.role ?? "player",
    });

    await this.store.getOrInitPlayerState(user.id);
    const token = await this.issueSession(user.id);
    await this.bus.emit("user.registered", { userId: user.id, username: user.username });

    const { password_hash: _, ...safeUser } = user;
    return { user: safeUser, token };
  }

  async login(input: {
    username: string;
    password: string;
  }): Promise<{ user: Omit<UserRecord, "password_hash">; token: string }> {
    const user = await this.store.findUserByUsername(input.username);
    if (!user) throw new Error("Invalid credentials");

    const ok = await verify(user.password_hash, input.password);
    if (!ok) throw new Error("Invalid credentials");

    const token = await this.issueSession(user.id);
    await this.bus.emit("user.logged_in", { userId: user.id });

    const { password_hash: _, ...safeUser } = user;
    return { user: safeUser, token };
  }

  async authenticateToken(token: string | undefined): Promise<Omit<UserRecord, "password_hash"> | null> {
    if (!token) return null;
    const session = await this.store.findSession(hashSessionToken(token));
    if (!session) return null;
    const user = await this.store.findUserById(session.user_id);
    if (!user) return null;
    const { password_hash: _, ...safeUser } = user;
    return safeUser;
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.store.deleteSession(hashSessionToken(token));
  }

  private async issueSession(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString("hex");
    await this.store.createSession({
      token_hash: hashSessionToken(token),
      user_id: userId,
      expires_at: new Date(Date.now() + SESSION_TTL_MS),
    });
    return token;
  }
}

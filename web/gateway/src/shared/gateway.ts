/**
 * What the gateway's two sites read from and do through the gateway (UI
 * design note, sections 8 and 13; rule E2). The sites see only these
 * interfaces: until Stage 2 builds the gateway's API, a fake (fake.ts)
 * stands behind them, and Stage 2 replaces it with HTTP calls without
 * touching a screen.
 *
 * The admin side never returns conversation or memory content (section 8),
 * and a provider key, once saved, comes back only as a hint of its last
 * characters (T3).
 */

import type { Locale } from "@nl/ui/i18n";

/** Who may create an account: anyone, people with an invitation, or nobody. */
export type SignUpPolicy = "open" | "invite" | "closed";

export interface Profile {
  name: string;
  email: string;
  /** When the account was created, as an ISO 8601 time. */
  created: string;
}

export type DeviceKind = "desktop" | "phone" | "server" | "device";

export interface Device {
  id: string;
  name: string;
  kind: DeviceKind;
  /** Such as "Windows 11" or "ESP32-S3". */
  platform: string;
  online: boolean;
  /** When it was last connected, as an ISO 8601 time. */
  lastSeen: string;
  enrolled: string;
}

/** An enrollment announcement: a device joined the account (T2). */
export interface Announcement {
  id: string;
  device: string;
  deviceName: string;
  kind: DeviceKind;
  at: string;
}

export interface UsageReport {
  today: { tokensIn: number; tokensOut: number; requests: number; cacheHitRate: number };
  /** Tokens used in this period against the operator's limit for it (E7). */
  day: { used: number; limit: number };
  month: { used: number; limit: number };
  /** The last 14 days, oldest first. */
  days: Array<{ date: string; tokens: number }>;
  byDevice: Array<{ name: string; tokens: number }>;
}

/** The operator's texts: terms, privacy policy, and the AI disclosure. */
export interface Legal {
  terms: string;
  privacy: string;
  disclosure: string;
}

/** The user site's side of the gateway: the signed-in person's own account. */
export interface UserGateway {
  policy(): Promise<SignUpPolicy>;
  /** Whether this browser is signed in. */
  session(): Promise<boolean>;
  signIn(email: string, password: string): Promise<void>;
  signUp(name: string, email: string, password: string, invitation?: string): Promise<void>;
  signOut(): Promise<void>;
  profile(): Promise<Profile>;
  rename(name: string): Promise<Profile>;
  /** Prepares a download of everything the account holds, memory included. */
  exportData(): Promise<{ bytes: number }>;
  deleteAccount(): Promise<void>;
  devices(): Promise<Device[]>;
  renameDevice(id: string, name: string): Promise<void>;
  removeDevice(id: string): Promise<void>;
  announcements(): Promise<Announcement[]>;
  dismissAnnouncement(id: string): Promise<void>;
  usage(): Promise<UsageReport>;
  legal(locale: Locale): Promise<Legal>;
}

export type Health = "ok" | "degraded" | "down";

export interface Overview {
  version: string;
  /** Seconds since the gateway started. */
  uptime: number;
  postgres: Health;
  redis: Health;
  accounts: number;
  devicesOnline: number;
  tokensToday: number;
  tokensMonth: number;
  policy: SignUpPolicy;
}

export interface ProviderKey {
  id: string;
  provider: "deepseek";
  label: string;
  /** The last characters of the secret; the secret itself is never returned. */
  hint: string;
  added: string;
  lastUsed: string | null;
}

export type AccountStatus = "active" | "disabled" | "invited";

export interface Account {
  id: string;
  name: string;
  email: string;
  status: AccountStatus;
  operator: boolean;
  devices: number;
  tokensMonth: number;
  created: string;
}

export interface Invitation {
  email: string;
  code: string;
}

/** Limits on an account (E7); null means no limit. */
export interface Limits {
  tokensPerDay: number | null;
  tokensPerMonth: number | null;
  requestsPerMinute: number | null;
  devices: number | null;
}

export interface LimitOverride {
  account: string;
  name: string;
  limits: Limits;
}

export interface Compliance {
  /** Minutes of chatting before the break reminder, or 0 for none. */
  breakMinutes: number;
  minorsMode: boolean;
  /** Crisis resources shown when the character sees someone at risk, per locale. */
  crisis: Record<Locale, string>;
  disclosure: Record<Locale, string>;
  termsUrl: string;
  privacyUrl: string;
}

export interface SetupInput {
  name: string;
  email: string;
  password: string;
  deepseekKey: string;
  policy: SignUpPolicy;
}

/** The admin site's side of the gateway, for the operator. */
export interface AdminGateway {
  /** Whether first-run setup has made the operator account. */
  isSetUp(): Promise<boolean>;
  setUp(input: SetupInput): Promise<void>;
  session(): Promise<boolean>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  overview(): Promise<Overview>;
  keys(): Promise<ProviderKey[]>;
  addKey(label: string, secret: string): Promise<void>;
  rotateKey(id: string, secret: string): Promise<void>;
  deleteKey(id: string): Promise<void>;
  accounts(): Promise<Account[]>;
  invite(email: string): Promise<Invitation>;
  setDisabled(id: string, disabled: boolean): Promise<void>;
  deleteAccount(id: string): Promise<void>;
  setPolicy(policy: SignUpPolicy): Promise<void>;
  limits(): Promise<{ defaults: Limits; overrides: LimitOverride[] }>;
  setDefaults(limits: Limits): Promise<void>;
  setOverride(account: string, limits: Limits): Promise<void>;
  removeOverride(account: string): Promise<void>;
  compliance(): Promise<Compliance>;
  setCompliance(compliance: Compliance): Promise<void>;
}

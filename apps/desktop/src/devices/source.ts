/**
 * The devices screen's seam (UI design note, section 5; architecture
 * invariants P3, T2). Stage 1 backs this with a scripted fake; Stage 2
 * wires it to the gateway's node registry and enrollment API.
 */

import type { Device } from "../conversation/source";

export interface DeviceRecord {
  id: string;
  name: string;
  type: Device["type"];
  self?: boolean;
  online: boolean;
  /** Shown when the device is offline. */
  lastSeen: string;
  version: string;
  capabilities: readonly string[];
  /** True when newly enrolled and waiting for the user to notice (T2). */
  recentEnrollment?: boolean;
}

export interface DevicesSource {
  subscribe(listener: () => void): () => void;
  devices(): readonly DeviceRecord[];
  rename(id: string, name: string): void;
  /** Revokes the device's credential and removes it immediately (T2). */
  remove(id: string): void;
  /** Dismisses the new-enrollment banner for a recognized device. */
  acknowledge(id: string): void;
  /** Enrolls a new device by name and type (Stage 1 fake). */
  add(name: string, type: Device["type"]): void;
}

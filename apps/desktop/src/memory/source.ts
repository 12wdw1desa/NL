/**
 * The memory screen's seam (UI design note, section 5; architecture
 * invariants S3, S4, S9, T10). Stage 1 backs this with a scripted fake;
 * Stage 4 replaces it with the gateway's shared file system without
 * rewriting the screen.
 */

/** Where a memory entry came from (T10). */
export type MemoryProvenance = "user" | "inferred" | "tool";

/** One memory file entry in the account's shared file system (S3). */
export interface MemoryEntry {
  id: string;
  /** File path inside the account's memory folder, such as `MEMORY.md`. */
  file: string;
  /** True for the index file that heads the memory list. */
  isIndex?: boolean;
  title: string;
  text: string;
  when: string;
  /** The device that wrote or last updated this entry. */
  device: string;
  provenance: MemoryProvenance;
  /** Urgent memory written immediately during a turn (S4). */
  urgent: boolean;
  /** Recent entry shown under the Recent filter. */
  recent: boolean;
}

/** What the memory screen reads and acts on. */
export interface MemorySource {
  subscribe(listener: () => void): () => void;
  /** Memory entries headed by the index file. Snapshot reference stays stable until changed. */
  entries(): readonly MemoryEntry[];
  /** Whether an organizing fork is currently updating memory (S4). */
  organizing(): boolean;
  /** Update the text of a memory entry. */
  edit(id: string, text: string): void;
  /** Delete a memory entry immediately (product rule 4, S9). */
  remove(id: string): void;
  /** Export every memory entry as a self-contained JSON document (S9). */
  exportAll(): string;
}

/**
 * What shows beside the pet besides its message bubbles (UI design note,
 * section 6), in the same place at the top of the pet's window:
 *
 * - the input, a one line field that a click on the pet or the menu's Say
 *   something opens; Enter sends to this device's most recently active
 *   session, or a new one, and Esc or leaving it closes it;
 * - the approval card, while the session the pet follows waits for one:
 *   Allow once, Deny, and Details, which opens the main window (Always allow
 *   is offered only there);
 * - the activity line, a short line saying what the character is doing.
 *
 * They take the pointer for themselves, so that pressing them never drags
 * the pet or makes it play.
 */

import { useState, type SyntheticEvent } from "react";
import { useI18n } from "../i18n/I18n";
import styles from "./PetPanels.module.css";

/** Keeps a panel's pointer events from reaching the pet under it. */
const own = {
  onMouseDown: (event: SyntheticEvent) => event.stopPropagation(),
  onClick: (event: SyntheticEvent) => event.stopPropagation(),
  onDoubleClick: (event: SyntheticEvent) => event.stopPropagation(),
};

export function PetInput({ onSend, onClose }: { onSend: (text: string) => void; onClose: () => void }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  return (
    <form
      className={styles.panel}
      {...own}
      onSubmit={(event) => {
        event.preventDefault();
        const words = text.trim();
        if (words) onSend(words);
        onClose();
      }}
    >
      <input
        className={styles.input}
        aria-label={t.pet.input}
        placeholder={t.pet.input}
        value={text}
        autoFocus
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
        onBlur={onClose}
      />
      <span className={styles.hint}>{t.pet.inputHint}</span>
    </form>
  );
}

export function PetApproval({
  name,
  action,
  onAnswer,
  onDetails,
}: {
  name: string;
  action: string;
  onAnswer: (decision: "allowed" | "denied") => void;
  onDetails: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className={styles.panel} role="alertdialog" aria-label={t.pet.wants(name, action)} {...own}>
      <p className={styles.text}>{t.pet.wants(name, action)}</p>
      <div className={styles.buttons}>
        <button type="button" className={styles.primary} onClick={() => onAnswer("allowed")}>
          {t.approval.allowOnce}
        </button>
        <button type="button" className={styles.button} onClick={() => onAnswer("denied")}>
          {t.approval.deny}
        </button>
        <button type="button" className={styles.link} onClick={onDetails}>
          {t.pet.details}
        </button>
      </div>
    </div>
  );
}

export function PetActivity({ text }: { text: string }) {
  return (
    <div className={styles.activity} role="status">
      <span className={styles.dot} aria-hidden />
      {text}
    </div>
  );
}

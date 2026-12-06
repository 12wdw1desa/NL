/**
 * Cards inside the conversation: questions the character asks (UI design
 * note, section 4.13), the tasks a session dispatched, and a task it
 * received (section 4.12; S8).
 */

import { useId, useState } from "react";
import {
  Check,
  CircleX,
  Clock,
  CornerDownRight,
  Inbox,
  LoaderCircle,
  MessageCircleQuestionMark,
  Split,
  WifiOff,
  X,
} from "lucide-react";
import { useI18n } from "../i18n/I18n";
import { Button } from "@nl/ui/Button";
import {
  countByStatus,
  type DispatchStatus,
  type DispatchedTask,
  type QuestionAnswer,
  type QuestionRequest,
  type SessionLink,
} from "./model";
import styles from "./Cards.module.css";

/**
 * A question the character asks in place (UI design note, section 4.13):
 * the options to pick from, Something else for the user's own words,
 * Answer, and Skip. A message typed in the composer answers it
 * too. Nothing is picked at first and no button takes the default focus, so
 * a stray Enter answers nothing.
 */
export function QuestionCard({
  question,
  character,
  onAnswer,
}: {
  question: QuestionRequest;
  character: string;
  onAnswer: (answer: QuestionAnswer) => void;
}) {
  const { t } = useI18n();
  const titleId = useId();
  const group = useId();
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [otherOn, setOtherOn] = useState(false);
  const [other, setOther] = useState("");
  const otherText = other.trim();
  const ready = picked.length > 0 || (otherOn && otherText !== "");
  const kind = question.multiple ? "checkbox" : "radio";

  const pick = (label: string) => {
    if (question.multiple) {
      setPicked(picked.includes(label) ? picked.filter((choice) => choice !== label) : [...picked, label]);
    } else {
      setPicked([label]);
      setOtherOn(false);
    }
  };
  const pickOther = () => {
    if (question.multiple) {
      setOtherOn(!otherOn);
    } else {
      setPicked([]);
      setOtherOn(true);
    }
  };
  const submit = () => {
    if (ready) onAnswer({ choices: [...picked], ...(otherOn && otherText ? { other: otherText } : {}) });
  };

  const { answer } = question;
  return (
    <section className={styles.card} data-kind="question" aria-labelledby={titleId}>
      <header className={styles.header}>
        <MessageCircleQuestionMark className={styles.questionIcon} aria-hidden />
        <h3 id={titleId} className={styles.title}>
          {t.question.title(character)}
        </h3>
      </header>
      <p className={styles.questionText}>{question.text}</p>
      {answer ? (
        "skipped" in answer ? (
          <p className={styles.decision}>
            <X aria-hidden />
            {t.question.skipped}
          </p>
        ) : (
          <p className={styles.decision}>
            <Check aria-hidden />
            {t.question.answered([...answer.choices, ...(answer.other ? [answer.other] : [])].join(t.question.separator))}
          </p>
        )
      ) : (
        <>
          <fieldset className={styles.options}>
            <legend className={styles.optionsHint}>{question.multiple ? t.question.pickAny : t.question.pickOne}</legend>
            {question.options.map((option) => (
              <label key={option.label} className={styles.option}>
                <input type={kind} name={group} checked={picked.includes(option.label)} onChange={() => pick(option.label)} />
                <span className={styles.optionText}>
                  <span>{option.label}</span>
                  {option.detail && <span className={styles.optionDetail}>{option.detail}</span>}
                </span>
              </label>
            ))}
            <label className={styles.option}>
              <input type={kind} name={group} checked={otherOn} onChange={pickOther} />
              <span className={styles.optionText}>{t.question.other}</span>
            </label>
            {otherOn && (
              <input
                className={styles.otherInput}
                type="text"
                value={other}
                placeholder={t.question.otherPlaceholder}
                aria-label={t.question.otherPlaceholder}
                autoFocus
                onChange={(event) => setOther(event.target.value)}
                onKeyDown={(event) => {
                  // Enter answers, except while an input method is composing.
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    submit();
                  }
                }}
              />
            )}
          </fieldset>
          <div className={styles.actions}>
            <Button variant="primary" disabled={!ready} onClick={submit}>
              {t.question.answer}
            </Button>
            <Button variant="ghost" onClick={() => onAnswer({ skipped: true })}>
              {t.question.skip}
            </Button>
            <span className={styles.typeBelow}>{t.question.typeBelow}</span>
          </div>
        </>
      )}
    </section>
  );
}

/** The icon of each dispatch status: quiet for running and done, warning for what waits on the user. */
function StatusIcon({ status }: { status: DispatchStatus }) {
  switch (status) {
    case "queued":
      return <Clock aria-hidden />;
    case "running":
      return (
        <span className={styles.spin}>
          <LoaderCircle aria-hidden />
        </span>
      );
    case "question":
      return <MessageCircleQuestionMark aria-hidden />;
    case "device":
      return <WifiOff aria-hidden />;
    case "done":
      return <Check aria-hidden />;
    case "failed":
      return <CircleX aria-hidden />;
  }
}

const STATUS_ORDER: readonly DispatchStatus[] = ["running", "question", "device", "queued", "done", "failed"];

/**
 * The tasks a session handed out (UI design note, section 4.12): each row
 * names the task, the session it went to (marked New when the harness
 * started it, or kept in this session), and its live status, and opens that
 * session. The footer says the tasks outlive this session.
 */
export function DispatchCard({ tasks, onOpenSession }: { tasks: DispatchedTask[]; onOpenSession: (id: string) => void }) {
  const { t } = useI18n();
  const titleId = useId();
  const counts = countByStatus(tasks);
  return (
    <section className={styles.card} data-kind="dispatch" aria-labelledby={titleId}>
      <header className={styles.header}>
        <Split className={styles.dispatchIcon} aria-hidden />
        <h3 id={titleId} className={styles.title}>
          {t.dispatch.title(tasks.length)}
        </h3>
        <span className={styles.meta}>
          {STATUS_ORDER.filter((status) => counts[status]).map((status) => t.dispatch.count[status](counts[status]!)).join(" · ")}
        </span>
      </header>
      <ul className={styles.tasks}>
        {tasks.map((task) => (
          <li key={task.id} className={styles.task} data-status={task.status}>
            <span className={styles.taskStatus} title={t.dispatch.status[task.status]}>
              <StatusIcon status={task.status} />
              <span className={styles.visuallyHidden}>{t.dispatch.status[task.status]}</span>
            </span>
            <span className={styles.taskTitle}>{task.title}</span>
            {task.session ? (
              <button
                type="button"
                className={styles.taskTarget}
                aria-label={t.dispatch.open(task.session.title)}
                onClick={() => onOpenSession(task.session!.id)}
              >
                <CornerDownRight aria-hidden />
                <span className={styles.targetTitle}>{task.session.title}</span>
                {task.session.created && <span className={styles.badge}>{t.dispatch.created}</span>}
                <span className={styles.targetWhere}>
                  {task.session.kind === "shared" ? t.dispatch.shared : task.session.device}
                </span>
              </button>
            ) : (
              <span className={styles.taskKept}>{t.dispatch.kept}</span>
            )}
            {task.note && <span className={styles.taskNote}>{task.note}</span>}
          </li>
        ))}
      </ul>
      <p className={styles.footer}>{t.dispatch.footer}</p>
    </section>
  );
}

/**
 * A task this session received from another (UI design note, section 4.12),
 * in the dispatcher's words, with a link to the session it came from.
 */
export function ReceivedCard({ text, from, onOpenSession }: { text: string; from: SessionLink; onOpenSession: (id: string) => void }) {
  const { t } = useI18n();
  const titleId = useId();
  return (
    <section className={styles.received} aria-labelledby={titleId}>
      <header className={styles.header}>
        <Inbox className={styles.receivedIcon} aria-hidden />
        <h3 id={titleId} className={styles.title}>
          {t.received.title}
        </h3>
        <button type="button" className={styles.fromLink} onClick={() => onOpenSession(from.id)}>
          {from.archived ? `${t.received.from(from.title)} · ${t.received.archived}` : t.received.from(from.title)}
        </button>
      </header>
      <p className={styles.receivedText}>{text}</p>
    </section>
  );
}

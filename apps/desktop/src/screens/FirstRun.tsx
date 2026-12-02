/**
 * First run and sign-in (UI design note, section 5, screen 1), as a
 * walkthrough over the main window: choose a language; enter the gateway
 * address, typed or filled in from the operator's invite link; sign in or
 * sign up; name this device; meet the character: that it is an AI (product
 * rule 5), what the gateway stores and who can read it (T1), and how to see
 * and delete memory; then optionally allow the microphone and notifications
 * and turn on the pet and start at login. Finishing opens the first session.
 *
 * Nothing is sent anywhere yet: sign-in arrives in Stage 2. Settings >
 * Account opens it again, for the demonstration.
 */

import { useState } from "react";
import { useI18n } from "../i18n/I18n";
import { LOCALE_NAMES, type Locale } from "../i18n/messages";
import { Avatar } from "../ui/Avatar";
import { Button } from "@nl/ui/Button";
import { Switch } from "@nl/ui/Switch";
import first from "./FirstRun.module.css";

interface Props {
  gateway: string;
  deviceName: string;
  onDone: () => void;
}

export function FirstRun({ gateway: invited, deviceName, onDone }: Props) {
  const { t, locale, setLocale } = useI18n();
  const texts = t.screens.firstRun;
  const steps = texts.steps;
  const [step, setStep] = useState(0);
  const [gateway, setGateway] = useState(invited);
  const [signUp, setSignUp] = useState(false);
  const [name, setName] = useState(deviceName);
  const [choices, setChoices] = useState({ microphone: false, notifications: true, pet: true, autostart: false });
  const last = step === steps.length - 1;

  let body;
  switch (step) {
    case 0:
      body = (
        <>
          <h2 className={first.title}>{texts.language}</h2>
          <div className={first.options} role="radiogroup" aria-label={texts.language}>
            {(Object.keys(LOCALE_NAMES) as Locale[]).map((option) => (
              <button key={option} type="button" role="radio" aria-checked={locale === option} className={first.option} onClick={() => setLocale(option)}>
                {LOCALE_NAMES[option]}
              </button>
            ))}
          </div>
        </>
      );
      break;
    case 1:
      body = (
        <>
          <h2 className={first.title}>{texts.gateway}</h2>
          <p className={first.hint}>{texts.gatewayHint}</p>
          <label className={first.field}>
            <span>{texts.gatewayLabel}</span>
            <input value={gateway} onChange={(event) => setGateway(event.target.value)} spellCheck={false} />
          </label>
          {gateway === invited && <span className={first.note}>{texts.fromInvite}</span>}
        </>
      );
      break;
    case 2:
      body = (
        <>
          <h2 className={first.title}>{signUp ? texts.signUp : texts.signIn}</h2>
          <span className={first.note}>{gateway}</span>
          <label className={first.field}>
            <span>{texts.email}</span>
            <input type="email" defaultValue="me@example.org" autoComplete="off" />
          </label>
          <label className={first.field}>
            <span>{texts.password}</span>
            <input type="password" defaultValue="demonstration" autoComplete="off" />
          </label>
          <button type="button" className={first.link} onClick={() => setSignUp(!signUp)}>
            {signUp ? texts.signIn : texts.signUp}
          </button>
        </>
      );
      break;
    case 3:
      body = (
        <>
          <h2 className={first.title}>{texts.deviceName}</h2>
          <p className={first.hint}>{texts.deviceHint}</p>
          <label className={first.field}>
            <span>{texts.deviceName}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
        </>
      );
      break;
    case 4:
      body = (
        <>
          <div className={first.meet}>
            <Avatar size={96} />
            <h2 className={first.title}>{texts.meet}</h2>
          </div>
          <ul className={first.points}>
            {texts.meetPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </>
      );
      break;
    default:
      body = (
        <>
          <h2 className={first.title}>{texts.permissions}</h2>
          <div className={first.switches}>
            {(["microphone", "notifications", "pet", "autostart"] as const).map((key) => (
              <Switch key={key} label={texts[key]} checked={choices[key]} onChange={(on) => setChoices({ ...choices, [key]: on })} />
            ))}
          </div>
        </>
      );
  }

  return (
    <div className={first.backdrop}>
      <div className={first.dialog} role="dialog" aria-modal="true" aria-label={texts.title}>
        <header className={first.header}>
          <span className={first.brand}>{texts.title}</span>
          <span className={first.step}>{texts.step(step + 1, steps.length)}</span>
        </header>
        <ol className={first.progress} aria-hidden>
          {steps.map((label, index) => (
            <li key={label} data-state={index < step ? "done" : index === step ? "current" : "todo"}>
              {label}
            </li>
          ))}
        </ol>
        <div className={first.body}>{body}</div>
        <footer className={first.footer}>
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              {texts.back}
            </Button>
          ) : (
            <span />
          )}
          <div className={first.footerEnd}>
            {last && (
              <Button variant="ghost" onClick={onDone}>
                {texts.skip}
              </Button>
            )}
            <Button variant="primary" onClick={() => (last ? onDone() : setStep(step + 1))}>
              {last ? texts.start : texts.next}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}

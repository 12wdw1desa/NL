/**
 * First-run setup of a new gateway (UI design note, section 8), in three
 * steps: the operator account, the DeepSeek key, and the sign-up policy.
 * The admin site shows it until setup is done, and then never again.
 */

import { useState } from "react";
import { Button } from "@nl/ui/Button";
import type { SetupInput } from "../shared/gateway";
import { useI18n } from "../shared/i18n";
import { Brand, DemoBadge, Field, LanguageSelect } from "../shared/parts";
import page from "../shared/Page.module.css";
import shell from "../shared/Shell.module.css";
import { PolicyChoice } from "./PolicyChoice";

const STEPS = 3;

export function SetupScreen({ onSetUp }: { onSetUp: (input: SetupInput) => Promise<void> }) {
  const { t } = useI18n();
  const texts = t.admin.setup;
  const [step, setStep] = useState(1);
  const [input, setInput] = useState<SetupInput>({ name: "", email: "", password: "", deepseekKey: "", policy: "closed" });
  const [busy, setBusy] = useState(false);
  const ready =
    step === 1 ? input.name.trim() !== "" && input.email.trim() !== "" && input.password.length >= 8 : step === 2 ? input.deepseekKey.trim().length >= 8 : true;
  const set = (patch: Partial<SetupInput>) => setInput({ ...input, ...patch });

  return (
    <main className={shell.centered}>
      <div className={`${shell.cardTop} ${shell.wide}`}>
        <Brand site={t.admin.site} />
        <LanguageSelect />
      </div>
      <form
        className={`${shell.signCard} ${shell.wide}`}
        onSubmit={async (event) => {
          event.preventDefault();
          if (step < STEPS) return setStep(step + 1);
          setBusy(true);
          try {
            await onSetUp({ ...input, name: input.name.trim(), email: input.email.trim(), deepseekKey: input.deepseekKey.trim() });
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className={shell.steps} aria-hidden>
          {Array.from({ length: STEPS }, (_, index) => (
            <span key={index} data-done={index < step} />
          ))}
        </div>
        <p className={page.hint}>{texts.step(step, STEPS)}</p>
        <h1>{texts.title}</h1>
        <DemoBadge />
        <p className={page.intro}>{texts.intro}</p>

        {step === 1 && (
          <fieldset className={page.fieldset}>
            <legend className={page.heading}>{texts.operator}</legend>
            <p className={page.hint}>{texts.operatorHint}</p>
            <Field label={t.common.name} autoComplete="name" value={input.name} onChange={(event) => set({ name: event.target.value })} />
            <Field label={t.common.email} type="email" autoComplete="email" value={input.email} onChange={(event) => set({ email: event.target.value })} />
            <Field
              label={t.common.password}
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={input.password}
              onChange={(event) => set({ password: event.target.value })}
            />
          </fieldset>
        )}
        {step === 2 && (
          <fieldset className={page.fieldset}>
            <legend className={page.heading}>{texts.key}</legend>
            <Field
              label={texts.keyLabel}
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="sk-…"
              hint={texts.keyHint}
              value={input.deepseekKey}
              onChange={(event) => set({ deepseekKey: event.target.value })}
            />
          </fieldset>
        )}
        {step === 3 && (
          <fieldset className={page.fieldset}>
            <legend className={page.heading}>{texts.policy}</legend>
            <PolicyChoice value={input.policy} onChange={(policy) => set({ policy })} />
            <p className={page.hint}>{texts.policyHint}</p>
          </fieldset>
        )}

        <div className={page.dialogButtons}>
          {step > 1 && (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              {texts.back}
            </Button>
          )}
          <Button type="submit" variant="primary" disabled={!ready || busy}>
            {step < STEPS ? texts.next : busy ? texts.finishing : texts.finish}
          </Button>
        </div>
      </form>
    </main>
  );
}

/**
 * Signing in, on either site, and signing up, on the user site as the
 * gateway's sign-up policy allows (UI design note, section 8): open shows
 * the form, invite only asks for an invitation code too, and closed says so
 * and offers only sign-in.
 *
 * Email and password are placeholders: the trust design decides how
 * sign-in works (open question 1), and this screen changes with it.
 */

import { useState } from "react";
import { Button } from "@nl/ui/Button";
import type { SignUpPolicy } from "./gateway";
import { useI18n } from "./i18n";
import { Brand, DemoBadge, Field, LanguageSelect } from "./parts";
import page from "./Page.module.css";
import styles from "./Shell.module.css";

interface Props {
  site?: string;
  /** The sign-up policy, on the user site; the admin site has no sign-up. */
  policy?: SignUpPolicy;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp?: (name: string, email: string, password: string, invitation?: string) => Promise<void>;
}

export function SignIn({ site, policy, onSignIn, onSignUp }: Props) {
  const { t } = useI18n();
  const [signingUp, setSigningUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invitation, setInvitation] = useState("");
  const [busy, setBusy] = useState(false);
  const canSignUp = onSignUp !== undefined && policy !== undefined;
  const ready = email.trim() !== "" && password !== "" && (!signingUp || (name.trim() !== "" && (policy !== "invite" || invitation.trim() !== "")));

  return (
    <main className={styles.centered}>
      <div className={styles.cardTop}>
        <Brand site={site} />
        <LanguageSelect />
      </div>
      <form
        className={styles.signCard}
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          try {
            if (signingUp && onSignUp) await onSignUp(name.trim(), email.trim(), password, invitation.trim() || undefined);
            else await onSignIn(email.trim(), password);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h1>{signingUp ? t.signIn.signUpTitle : site ? t.signIn.adminTitle : t.signIn.title}</h1>
        <DemoBadge />
        {signingUp && policy === "invite" && <p className={page.hint}>{t.signIn.inviteOnly}</p>}
        {signingUp && <Field label={t.common.name} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />}
        <Field label={t.common.email} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Field
          label={t.common.password}
          type="password"
          autoComplete={signingUp ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {signingUp && policy === "invite" && (
          <Field label={t.signIn.invitation} autoComplete="off" value={invitation} onChange={(event) => setInvitation(event.target.value)} />
        )}
        <Button type="submit" variant="primary" disabled={!ready || busy}>
          {busy ? t.signIn.working : signingUp ? t.signIn.signUp : t.signIn.submit}
        </Button>
        <p className={page.hint}>{site ? t.signIn.adminHint : t.signIn.demoHint}</p>
        {canSignUp &&
          (policy === "closed" && !signingUp ? (
            <p className={page.hint}>{t.signIn.closed}</p>
          ) : (
            <button type="button" className={styles.link} onClick={() => setSigningUp(!signingUp)}>
              {signingUp ? t.signIn.toSignIn : t.signIn.toSignUp}
            </button>
          ))}
      </form>
    </main>
  );
}

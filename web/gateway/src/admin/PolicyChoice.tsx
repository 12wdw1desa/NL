/** The sign-up policy as three choices, in first-run setup and on Accounts. */

import type { SignUpPolicy } from "../shared/gateway";
import { useI18n } from "../shared/i18n";
import page from "../shared/Page.module.css";

const POLICIES: readonly SignUpPolicy[] = ["open", "invite", "closed"];

export function PolicyChoice({ value, onChange }: { value: SignUpPolicy; onChange: (policy: SignUpPolicy) => void }) {
  const { t } = useI18n();
  return (
    <div className={page.choices} role="radiogroup" aria-label={t.admin.accounts.policy}>
      {POLICIES.map((policy) => (
        <label key={policy} className={page.choice}>
          <input type="radio" name="policy" value={policy} checked={value === policy} onChange={() => onChange(policy)} />
          {t.common.policies[policy]}
        </label>
      ))}
    </div>
  );
}

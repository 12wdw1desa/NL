/**
 * Character (UI design note, section 5, screen 4): the large avatar, the
 * name, a short persona summary from the pack, and the installed packs.
 * Switching packs changes look, voice, and persona; memory stays the same.
 * Packs are imported as data only (T8).
 *
 * On scripted data for now (demo.ts); the behavior arrives in Stage 6.
 */

import { useState } from "react";
import { Plus } from "lucide-react";
import { useI18n } from "../i18n/I18n";
import { Avatar } from "../ui/Avatar";
import { Button } from "@nl/ui/Button";
import type { CharacterPack } from "./demo";
import { DemoBadge } from "./parts";
import styles from "./Screen.module.css";
import character from "./CharacterScreen.module.css";

export function CharacterScreen({ packs }: { packs: readonly CharacterPack[] }) {
  const { t } = useI18n();
  const texts = t.screens.character;
  const [current, setCurrent] = useState(packs[packs.length - 1]?.id ?? "");
  const pack = packs.find((item) => item.id === current) ?? packs[0];
  if (!pack) return null;

  return (
    <main className={styles.screen} aria-label={texts.title}>
      <div className={styles.column}>
        <p className={styles.intro}>{texts.intro}</p>
        <DemoBadge />
        <section className={character.hero} aria-label={pack.name}>
          <Avatar size={128} cue="idle" label={pack.name} />
          <div className={character.who}>
            <h2 className={character.name}>{pack.name}</h2>
            <span className={styles.meta}>{texts.persona}</span>
            <p className={character.persona}>{pack.persona}</p>
          </div>
        </section>
        <section className={styles.section} aria-label={texts.packs}>
          <div className={styles.top}>
            <h2 className={styles.heading}>{texts.packs}</h2>
            <Button size="sm" icon={<Plus />}>
              {texts.add}
            </Button>
          </div>
          <ul className={styles.card}>
            {packs.map((item) => (
              <li key={item.id} className={styles.row}>
                <Avatar size={32} />
                <div className={styles.rowMain}>
                  <span className={styles.rowTitle}>
                    {item.name}
                    {item.builtin && <span className={styles.tag}>{texts.builtin}</span>}
                  </span>
                  <span className={styles.meta}>{texts.by(item.author)}</span>
                </div>
                {item.id === pack.id ? (
                  <span className={styles.tag} data-tone="accent">
                    {texts.current}
                  </span>
                ) : (
                  <Button size="sm" onClick={() => setCurrent(item.id)}>
                    {texts.use}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

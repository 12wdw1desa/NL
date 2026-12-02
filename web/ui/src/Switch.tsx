/**
 * An on/off switch with its label (Radix Switch: keyboard and screen reader
 * support). `hideLabel` keeps the label for screen readers only, for a
 * switch whose row already names what it turns on.
 */

import { useId } from "react";
import { Switch as RadixSwitch } from "radix-ui";
import styles from "./Switch.module.css";

export function Switch({
  label,
  checked,
  onChange,
  hideLabel = false,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <span className={styles.field}>
      <label className={hideLabel ? styles.hidden : styles.label} htmlFor={id}>
        {label}
      </label>
      <RadixSwitch.Root id={id} className={styles.root} checked={checked} onCheckedChange={onChange}>
        <RadixSwitch.Thumb className={styles.thumb} />
      </RadixSwitch.Root>
    </span>
  );
}

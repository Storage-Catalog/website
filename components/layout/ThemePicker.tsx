"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Theme = "system" | "light" | "dark";

function changeTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    if (next === "system") localStorage.removeItem("catalog-theme");
    else localStorage.setItem("catalog-theme", next);
  } catch {
    // Switching the current page is still possible without persistent storage.
  }
}

const themes = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "system", label: "System", Icon: Monitor },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

export function ThemePicker() {
  const [selected, setSelected] = useState("system");
  useEffect(() => {
    // The initial preference is applied before paint in the root layout.
    const id = requestAnimationFrame(() => setSelected(document.documentElement.dataset.theme || "system"));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <fieldset className="theme-toggle">
      <legend className="sr-only">Color theme</legend>
      {themes.map(({ value, label, Icon }) => (
        <label key={value} title={value === "system" ? "Use system theme" : label + " theme"}>
          <input
            type="radio"
            className="sr-only"
            name="theme"
            value={value}
            aria-label={label}
            checked={selected === value}
            onChange={() => {
              setSelected(value);
              changeTheme(value);
            }}
          />
          <Icon size={16} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

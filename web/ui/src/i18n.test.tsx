import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
import { LOCALE_KEY, createI18n, localeFor, storedLocale } from "./i18n";

afterEach(cleanup);

const { I18nProvider, useI18n } = createI18n({ en: { hello: "Hello" }, "zh-CN": { hello: "你好" } });

function Probe() {
  const { t, setLocale } = useI18n();
  return (
    <button type="button" onClick={() => setLocale("zh-CN")}>
      {t.hello}
    </button>
  );
}

describe("createI18n", () => {
  it("renders the initial locale's catalog and switches, remembering the choice", () => {
    render(
      <I18nProvider initial="en">
        <Probe />
      </I18nProvider>,
    );
    expect(document.documentElement.lang).toBe("en");
    act(() => screen.getByRole("button").click());
    expect(screen.getByRole("button").textContent).toBe("你好");
    expect(document.documentElement.lang).toBe("zh-CN");
    expect(localStorage.getItem(LOCALE_KEY)).toBe("zh-CN");
  });

  it("reads the system language and only valid stored locales", () => {
    expect(localeFor("zh-Hant-TW")).toBe("zh-CN");
    expect(localeFor("ja")).toBe("en");
    expect(localeFor(undefined)).toBe("en");
    expect(storedLocale({ getItem: () => "fr" })).toBeUndefined();
    expect(storedLocale({ getItem: () => "en" })).toBe("en");
  });
});

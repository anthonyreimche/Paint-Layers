// A stand-in for api.i18n: messages keyed by their English, `{placeholders}`
// filled the way core fills them, with every key asked for recorded.

import type { SafelightAPI } from "../src/safelight";

export interface FakeI18n {
  i18n: SafelightAPI["i18n"];
  /** Every key the extension asked for, in any language. */
  asked: Set<string>;
}

export function fakeI18n(language = "en", messages: Readonly<Record<string, string>> = {}): FakeI18n {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return (messages[key] ?? key).replace(/\{(\w+)\}/g, (token, name: string) =>
      values?.[name] === undefined ? token : String(values[name]),
    );
  };
  return {
    asked,
    i18n: { t, useT: () => t, language: () => language, useLanguage: () => language, onChange: () => () => {} },
  };
}

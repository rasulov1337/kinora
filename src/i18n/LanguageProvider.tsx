import {
  createContext,
  useContext,
  useMemo,
  useState,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { formatters, languages, type Language } from "./format.mts";
const key = "kinora-language";
function initialLanguage(): Language {
  const saved = localStorage.getItem(key);
  return saved === "ru" || saved === "tr" ? saved : "en";
}
const Context = createContext<
  | (ReturnType<typeof formatters> & { setLanguage: (value: string) => void })
  | null
>(null);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState(initialLanguage);
  const value = useMemo(
    () => ({
      ...formatters(lang),
      setLanguage(value: string) {
        if (!Object.hasOwn(languages, value)) return;
        set(value as Language);
        try {
          localStorage.setItem(key, value);
        } catch {
          /* The current session still uses the selected language. */
        }
      },
    }),
    [lang],
  );
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    document.title = "Kinora · " + value.t("Family tree");
  }, [lang, value]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useLanguage() {
  const value = useContext(Context);
  if (!value) throw Error("Missing LanguageProvider");
  return value;
}

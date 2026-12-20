import { relationshipFormatter } from "./relationships.mts";
import { messages } from "./messages.mts";
import {
  birthParts,
  birthLabel as englishBirth,
  dateLabel as englishDate,
} from "../domain/people/dates.mts";
import type { Person } from "../domain/people/person.mts";
export const languages = { en: "English", ru: "Русский", tr: "Türkçe" };
export type Language = keyof typeof languages;

export function formatters(lang: Language) {
  function t(key: string, values: Record<string, string | number> = {}) {
    const message =
      lang === "en" ? key : (messages[key]?.[lang === "ru" ? 0 : 1] ?? key);
    return message.replace(/\{(\w+)\}/g, (token, k) =>
      String(values[k] ?? token),
    );
  }
  function errorText(message: string) {
    if (lang === "en" || Object.hasOwn(messages, message)) return t(message);
    for (const prefix of [
      "Invalid details for person",
      "Invalid parents for",
      "Invalid portrait for",
      "Invalid husband for",
      "Could not load the portrait for",
      "Invalid",
    ]) {
      if (message.startsWith(prefix + " ")) {
        const detail = message.slice(prefix.length + 1);
        return t(prefix) + ": " + (prefix === "Invalid" ? t(detail) : detail);
      }
    }
    return message;
  }
  const plurals = new Intl.PluralRules(lang);
  function count(n: number, kind: "people" | "generations" | "years") {
    const nouns = {
      people: ["person", "people", "человек", "человека", "человек", "kişi"],
      generations: [
        "generation",
        "generations",
        "поколение",
        "поколения",
        "поколений",
        "kuşak",
      ],
      years: ["year", "years", "год", "года", "лет", "yıl"],
    }[kind];
    const form = plurals.select(n);
    return (
      n +
      " " +
      nouns[
        lang === "en"
          ? Number(n !== 1)
          : lang === "tr"
            ? 5
            : form === "one"
              ? 2
              : form === "few"
                ? 3
                : 4
      ]
    );
  }
  const months = Array.from({ length: 12 }, (_, i) =>
    new Date(2024, i, 1).toLocaleString(lang, { month: "long" }),
  );
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleString(lang, { weekday: "short" }),
  );
  const shortDate = new Intl.DateTimeFormat(lang, {
    month: "short",
    day: "numeric",
  });
  const dayMonth = (month: number, day: number) =>
    shortDate.format(new Date(2024, month - 1, day));
  function birthLabel(date: string) {
    if (lang === "en") return englishBirth(date);
    const { mode, year, month, day } = birthParts(date);
    if (mode === "unknown")
      return lang === "ru" ? "Дата неизвестна" : "Doğum tarihi bilinmiyor";
    if (mode === "around") return (lang === "ru" ? "ок. " : "yakl. ") + year;
    if (day)
      return dayMonth(Number(month), Number(day)) + (year ? " " + year : "");
    if (month) return months[Number(month) - 1] + " " + year;
    return englishBirth(date);
  }
  function dateLabel(p: Person) {
    if (lang === "en") return englishDate(p);
    if (!p.deceased) return birthLabel(p.date);
    const born = !p.date
      ? "?"
      : birthParts(p.date).mode === "exact"
        ? p.date.slice(0, 4)
        : birthLabel(p.date);
    return (
      born +
      " · " +
      (p.death
        ? (lang === "ru" ? "ум. " : "ö. ") + p.death.slice(0, 4)
        : t("Deceased"))
    );
  }
  return {
    relationship: relationshipFormatter(lang),
    lang,
    t,
    errorText,
    count,
    months,
    weekdays,
    dayMonth,
    birthLabel,
    dateLabel,
  };
}

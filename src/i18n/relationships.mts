import { relationshipLabel } from "../domain/family/relationships.mts";
import type { Language } from "./format.mts";

export function relationshipFormatter(
  lang: Language,
): typeof relationshipLabel {
  if (lang === "en") return relationshipLabel;
  return (from, to, up, down) => {
    const ru = lang === "ru";
    const gender = (male: string, female: string, other: string) =>
      to.sex === "Male" ? male : to.sex === "Female" ? female : other;
    const distance = up + down;
    if (!up || !down) {
      if (distance === 1)
        return up
          ? ru
            ? gender("Отец", "Мать", "Родитель")
            : gender("Baba", "Anne", "Ebeveyn")
          : ru
            ? gender("Сын", "Дочь", "Ребёнок")
            : gender("Oğul", "Kız", "Çocuk");
      if (ru && distance <= 6) {
        const base = up
          ? gender("дедушка", "бабушка", "предок")
          : gender("внук", "внучка", "потомок");
        if (to.sex !== "Unspecified") {
          const word = "пра".repeat(distance - 2) + base;
          return word[0].toUpperCase() + word.slice(1);
        }
      }
      if (!ru && distance <= 3) {
        const base = up ? gender("Büyükbaba", "Büyükanne", "Ata") : "Torun";
        return distance === 2 ? base : "Büyük " + base.toLocaleLowerCase("tr");
      }
      return ru
        ? (up ? "Предок" : "Потомок") + " · " + distance + " пок."
        : distance + ". kuşak " + (up ? "ata" : "torun");
    }
    if (up === 1 && down === 1) {
      const half =
        from.parents.length === 2 &&
        to.parents.length === 2 &&
        to.parents.some((id) => !from.parents.includes(id));
      if (ru)
        return half
          ? gender(
              "Неполнородный брат",
              "Неполнородная сестра",
              "Общий родитель",
            )
          : gender("Брат", "Сестра", "Брат или сестра");
      const sibling = gender("Erkek kardeş", "Kız kardeş", "Kardeş");
      return half ? sibling + " (tek ortak ebeveyn)" : sibling;
    }
    if (up === 1 || down === 1) {
      const older = up > down;
      const extra = Math.max(up, down) - 2;
      if (!ru) {
        const term = older
          ? gender("Amca veya dayı", "Hala veya teyze", "Ebeveynin kardeşi")
          : "Yeğen";
        return extra
          ? term + " (" + extra + " kuşak " + (older ? "yukarı" : "aşağı") + ")"
          : term;
      }
      if (extra === 1)
        return older
          ? gender(
              "Двоюродный дедушка",
              "Двоюродная бабушка",
              "Родня старшего поколения",
            )
          : gender(
              "Внучатый племянник",
              "Внучатая племянница",
              "Родня младшего поколения",
            );
      const term = older
        ? gender("Дядя", "Тётя", "Дядя или тётя")
        : gender("Племянник", "Племянница", "Племянник или племянница");
      return extra
        ? term + " (" + extra + " пок. " + (older ? "выше" : "ниже") + ")"
        : term;
    }
    const degree = Math.min(up, down) - 1;
    const gap = Math.abs(up - down);
    let cousin = degree === 1 ? "Kuzen" : degree + ". derece kuzen";
    if (ru) {
      const prefix = ["", "Двоюродн", "Троюродн", "Четвероюродн", "Пятиюродн"][
        degree
      ];
      cousin = prefix
        ? prefix + gender("ый брат", "ая сестра", "ая родня")
        : "Родство · " + (degree + 1) + "-юродные";
    }
    return (
      cousin +
      (gap ? " (" + gap + (ru ? " пок. разницы" : " kuşak fark") + ")" : "")
    );
  };
}

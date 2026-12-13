import type { ContentIndexItem } from "./content-index";

const normalize = (text: string) => text.toLowerCase().normalize("NFD")
  .replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function searchContent(items: ContentIndexItem[], query: string, limit = 5) {
  const phrase = normalize(query);
  if (!phrase) return [];
  const terms = [...new Set(phrase.split(" "))];

  return items.map((item) => {
    const title = normalize(item.title);
    const metadata = normalize([
      item.summary, item.excerpt, item.event, item.location,
      ...item.labels, ...item.relatedLabels, ...(item.keywords ?? []),
    ].join(" "));
    const score = terms.reduce((sum, term) =>
      sum + (title.includes(term) ? 4 : metadata.includes(term) ? 1 : 0), 0);
    const bonus = title === phrase ? 100 : title.includes(phrase) ? 20 : 0;
    return { item, score: score + bonus };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, limit)
    .map(({ item }) => item);
}

export const originalArticle =
  "/2026/09/21/how-forward-deployed-engineering-turns-intelligence-into-lasting-value";

export type Artwork = "threshold" | "pattern" | "beside" | "effort" | "choice" | "waiting" | "satchel" | "carry-on";

type Plate = {
  art: Artwork;
  id: string;
  caption: string;
  alt: string;
  kind: "cover" | "scene" | "quotation";
  text: string;
  body?: string;
};

// Illustrated prologue to peibolsang/peibolsang#76.
export const plates: readonly Plate[] = [
  {
    id: "threshold",
    art: "threshold",
    caption: "The threshold",
    alt: "An engineer stands in the sunlit doorway. Inside, a woman continues drawing at her desk.",
    kind: "cover",
    text: "After the engineer leaves",
    body: "On forward deployed engineering",
  },
  {
    id: "beside",
    art: "pattern",
    caption: "The distance",
    alt: "A tailor’s tidy outline lies beside a matching piece of rust-colored fabric, patched and mended by hand.",
    kind: "scene",
    text: "There’s a distance between the work people do and the way you model it in a system.",
  },
  {
    id: "promise",
    art: "beside",
    caption: "Up close",
    alt: "By the window, a woman reads a letter. Her colleague sits a little way along the table, looking at the page.",
    kind: "scene",
    text: "That distance starts to narrow when you work beside them.",
  },
  {
    id: "judgment",
    art: "effort",
    caption: "What’s still hard",
    alt: "A woman rubs her temple at the end of the day. Two stacks of papers are still on her desk.",
    kind: "scene",
    text: "What the system leaves unfinished becomes part of someone’s day.",
  },
  {
    id: "effort",
    art: "choice",
    caption: "Staying",
    alt: "Seated apart at the desk, the woman points to a spot on a sheet and her colleague marks it with his pencil.",
    kind: "scene",
    text: "Together, you choose what to change first.",
    body: "You stay to see whether their day gets any easier.",
  },
  {
    id: "second-shop",
    art: "waiting",
    caption: "Being needed",
    alt: "Work has stopped beneath the workshop arch. Two makers look toward the colleague holding the folded note.",
    kind: "scene",
    text: "The next decision is yours before anyone says a word.",
  },
  {
    id: "empty-chair",
    art: "satchel",
    caption: "What goes home",
    alt: "The engineer draws a chair at his drafting board. His open leather satchel, already full of papers, sits on the orange chair beside him.",
    kind: "scene",
    text: "And much of what you built goes with you each day.",
  },
  {
    id: "carry-on",
    art: "carry-on",
    caption: "After you leave",
    alt: "Seen through an open doorway, two colleagues carry on at the table as a visitor leaves.",
    kind: "scene",
    text: "So, can the team evolve the system you built together without you?",
  },
];

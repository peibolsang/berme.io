import cover from "./art/cover.webp";
import coverPortrait from "./art/cover-portrait.webp";
import notes from "./art/nine-seconds.webp";
import notesPortrait from "./art/nine-seconds-portrait.webp";
import breakfast from "./art/breakfast.webp";
import breakfastPortrait from "./art/breakfast-portrait.webp";
import row from "./art/row-g.webp";
import rowPortrait from "./art/row-g-portrait.webp";
import felt from "./art/the-first-lesson.webp";
import feltPortrait from "./art/the-first-lesson-portrait.webp";
import hall from "./art/another-hall.webp";
import hallPortrait from "./art/another-hall-portrait.webp";

export const pianoCover = {
  id: "cover",
  caption: "The other end of the room",
  text: "The Other End of the Room",
  body: "For twenty years I listened from row G while my wife, Anna, played the piano. I wanted to write her a tune and thought I needed lessons first.",
  image: cover,
  portrait: coverPortrait,
  alt: "A graphite line runs from a grand piano on a low blue stage to a listener in plum seated beside a row of folding chairs.",
};

export const scenes = [
  pianoCover,
  {
    id: "nine-seconds",
    caption: "Four notes",
    text: "After rehearsal, we sat at the player piano. Anna connected her tablet, and I hummed four quiet notes into it.",
    body: "I put a low note and a pause before them. When I tapped Play, the keys moved and I heard my tune.",
    image: notes,
    portrait: notesPortrait,
    alt: "A woman in plum leans toward the keys of a blue grand piano. Two pencil lines cross beneath the open lid, beside a folded score.",
  },
  {
    id: "breakfast",
    caption: "Breakfast",
    text: "At breakfast, Anna hummed my tune while she looked for her keys. I’d always come home with her music in my head. Now she had mine.",
    body: "“Will you play it for me tonight?” I asked.",
    image: breakfast,
    portrait: breakfastPortrait,
    alt: "Steam curls from a plum cup on checked linen. A blue cup, a teaspoon and two house keys sit beside it in the window light.",
  },
  {
    id: "row-g",
    caption: "Row G",
    text: "That evening we had the hall to ourselves. From row G I heard Anna play my tune as I’d written it.",
    body: "“Would it sound fuller if you let the low note ring under the other four?” I called.",
    image: row,
    portrait: rowPortrait,
    alt: "Two empty folding chairs face the piano. A broad stroke of dark blue nearly hides four pale marks between the chairs and the stage.",
  },
  {
    id: "the-first-lesson",
    caption: "The first lesson",
    text: "Anna tried it. The piano sounded fuller, but I could barely hear my four quiet notes.",
    body: [
      "“I miss the pause,” I said. “Can I choose when the low note stops?”",
      "“Once I let go of the key, the note rings until I lift the pedal,” Anna said. “Show me where.”",
    ].join("\n\n"),
    image: felt,
    portrait: feltPortrait,
    alt: "Inside the piano, a strip of dark blue felt sits just above three silver-grey strings. A row of tuning pins follows the metal frame.",
  },
  {
    id: "another-hall",
    caption: "Across the room",
    text: "I crossed from row G to sit beside Anna and penciled “Pedal up” where the pause began.",
    body: "My first lesson was about a tune she’d hummed over breakfast. What if a coding agent turned your idea into a program you could run before yours?",
    image: hall,
    portrait: hallPortrait,
    alt: "A plum coat hangs over a chair at the back of a blue hall. Across the floor, a pianist sits on a low stage beneath a row of high windows.",
  },
] as const;

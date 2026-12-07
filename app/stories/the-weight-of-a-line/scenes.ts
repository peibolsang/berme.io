import cover from "./art/cover.webp";
import notebook from "./art/notebook.webp";
import measure from "./art/measure.webp";
import lowWater from "./art/low-water.webp";
import secondReader from "./art/second-reader.webp";
import november from "./art/november.webp";
import memory from "./art/memory.webp";
import nextCrossing from "./art/next-crossing.webp";

export const scenes = [
  {
    id: "cover",
    focus: [74, 35] as const,
    image: cover,
    caption: "Cover",
    text: "The weight of a line",
    body: "On learning to trust an agent",
    alt: "A black line hangs between the banks of a winding blue river. A vermilion sun floats above it.",
  },
  {
    id: "notebook",
    focus: [44, 52] as const,
    image: notebook,
    caption: "The notebook",
    text: "You ask a friend to map a valley he’s never seen.",
    body: "Your daughter wants to walk your childhood paths during her November school break. You lend him your notebook of summer sketches, with the distances marked between turns.",
    alt: "A river winds across an open notebook and flows off the page. A pencil stroke crosses the fold.",
  },
  {
    id: "measure",
    focus: [39, 25] as const,
    image: measure,
    caption: "The measure",
    text: "Your friend draws the map to scale.",
    body: "Your five stepping stones become a fine black line across the river. You check both ends. Each meets the footpath exactly.",
    alt: "A brass drafting compass spans the curve of the river, its long shadow reaching up the valley.",
  },
  {
    id: "low-water",
    focus: [52, 48] as const,
    image: lowWater,
    caption: "The summer crossing",
    text: "You remember crossing there barefoot in August.",
    body: "The third stone would tip under your weight unless you landed a little to the left.",
    alt: "Five ochre stepping stones stand clear of a thin ribbon of water under a small red sun.",
  },
  {
    id: "second-reader",
    focus: [53, 46] as const,
    image: secondReader,
    caption: "The finished map",
    text: "“Would you send your daughter this way?” your friend asks.",
    body: "“Of course,” you say. “I’ve crossed there a hundred times.” He hands you the finished map.",
    alt: "Two translucent maps hang one above the other. The same river and crossing appear on both.",
  },
  {
    id: "november",
    focus: [19, 50] as const,
    image: november,
    caption: "November",
    text: "In November, you hand your daughter the map.",
    body: "She follows the line alone. On the far bank, the path goes on. All five stones are under water. She photographs the spot where she turns back.",
    alt: "A figure in a red coat stands at the flooded river. Two stones are just visible beneath the blue.",
  },
  {
    id: "memory",
    focus: [70, 52] as const,
    image: memory,
    caption: "What you keep",
    text: "The banks still match.",
    body: "Back home, she hands you the photo. You lay it beside your sketch. The river has risen. Every page you gave your friend came from a summer walk.",
    alt: "A photograph of high water is pinned to a notebook drawing of the exposed stepping stones.",
  },
  {
    id: "next-crossing",
    focus: [23, 46] as const,
    image: nextCrossing,
    caption: "The next crossing",
    text: "You show your friend the November photo.",
    body: "He updates the map, marking the crossing “Low water only.” What would the map tell a stranger standing where your daughter turned back?",
    alt: "An adult and a child study a map together at a bend in the river. Evening light catches the tops of the stones.",
  },
] as const;

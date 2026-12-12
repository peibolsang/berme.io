import cover from "./art/cover.webp";
import coverPortrait from "./art/cover-portrait.webp";
import bend from "./art/bend.webp";
import bendPortrait from "./art/bend-portrait.webp";
import drawing from "./art/drawing.webp";
import drawingPortrait from "./art/drawing-portrait.webp";
import loaves from "./art/loaves.webp";
import loavesPortrait from "./art/loaves-portrait.webp";
import queue from "./art/queue.webp";
import queuePortrait from "./art/queue-portrait.webp";
import council from "./art/council.webp";
import councilPortrait from "./art/council-portrait.webp";
import timber from "./art/timber.webp";
import timberPortrait from "./art/timber-portrait.webp";
import bridge from "./art/bridge.webp";
import bridgePortrait from "./art/bridge-portrait.webp";
import water from "./art/water.webp";
import waterPortrait from "./art/water-portrait.webp";
import cart from "./art/cart.webp";
import cartPortrait from "./art/cart-portrait.webp";

export const ferryCover = {
  id: "cover",
  caption: "The ferry bell",
  text: "The Ferry Bell",
  body: "You could smell Rosa’s bread across the river. To buy a loaf, you had to walk an hour.",
  image: cover,
  portrait: coverPortrait,
  alt: "A bell hangs against a vermilion sky. Across the river, a wisp of smoke rises from the bakery.",
} as const;

export const scenes = [
  ferryCover,
  {
    id: "bend",
    caption: "The shortcut",
    text: "The only bridge was a long way upstream.",
    body: "From the hill, though, Tomás could see two paths winding down to the same quiet bend, one from his street, the other from Rosa’s door.",
    image: bend,
    portrait: bendPortrait,
    alt: "Tomás shades his eyes with one hand. Across the water, a path leads straight to the bakery.",
  },
  {
    id: "drawing",
    caption: "The first sketch",
    text: "That evening, Tomás drew a footbridge.",
    body: "Months of work, he reckoned. And Rosa’s next batch was due out of the oven at six.",
    image: drawing,
    portrait: drawingPortrait,
    alt: "Beside his red cap, Tomás pencils in the last stretch of a timber footbridge.",
  },
  {
    id: "loaves",
    caption: "The first crossing",
    text: "At dawn, Tomás borrowed a boat.",
    body: "He brought back warm bread for the whole street. Next morning, his neighbours were waiting on the bank.",
    image: loaves,
    portrait: loavesPortrait,
    alt: "In a red cap and white shirt, Tomás rows home with a basket of golden loaves.",
  },
  {
    id: "queue",
    caption: "The ferryman",
    text: "If you wanted to cross, you rang the bell.",
    body: "Half the town had rung it by midsummer, and people had taken to calling him Tomás the ferryman.",
    image: queue,
    portrait: queuePortrait,
    alt: "A long queue stretches back from the bell. Out on the river, Tomás rows a single passenger across.",
  },
  {
    id: "council",
    caption: "The proposal",
    text: "Tomás spread his drawing on the council table.",
    body: "The paper had worn thin at the folds.\n\n“Let’s build it.”\n\n“You’ll do yourself out of a job,” said the mayor.\n\n“Why do you think I borrowed the boat?”",
    image: council,
    portrait: councilPortrait,
    alt: "Tomás sets his red cap on the council table and points to his sketch of a footbridge.",
  },
  {
    id: "timber",
    caption: "The spare plank",
    text: "The bridge took all winter.",
    body: "When Tomás and the carpenters laid the last plank, he left a spare at the sawmill so anyone could cut another to fit.",
    image: timber,
    portrait: timberPortrait,
    alt: "From his boat, Tomás lifts a long plank to a carpenter kneeling on the unfinished bridge.",
  },
  {
    id: "bridge",
    caption: "The new crossing",
    text: "By spring, you could walk to Rosa’s in five minutes.",
    body: "A market grew up at her end of the bridge, and Rosa took on two apprentices.\n\nTomás gave the boat back.",
    image: bridge,
    portrait: bridgePortrait,
    alt: "The two paths now meet across a timber bridge. People come and go between the stalls of a new market beside the bakery.",
  },
  {
    id: "summer",
    art: ferryCover.id,
    caption: "One summer",
    text: "Tomás’s life’s work was making his town a better place to live.",
    body: "Being a ferryman was just something he did one summer.",
    image: ferryCover.image,
    portrait: ferryCover.portrait,
    alt: "The ferry bell hangs still above the river.",
  },
  {
    id: "water",
    caption: "The well",
    text: "One morning at the well, he offered to carry a bucket home for Clara.",
    body: "Halfway up the hill he changed hands.\n\n“How many trips do you make a day?”",
    image: water,
    portrait: waterPortrait,
    alt: "Clara and Tomás walk uphill together, each carrying a pail of water. Their long violet shadows fall behind them.",
  },
  {
    id: "cart",
    caption: "The borrowed cart",
    text: "That afternoon, Tomás borrowed a cart.",
    image: cart,
    portrait: cartPortrait,
    alt: "Tomás pulls a blue handcart up the same hill, three full buckets of water glinting in the sun.",
  },
] as const;

export function printId(scene: (typeof scenes)[number]) {
  return "art" in scene ? scene.art : scene.id;
}

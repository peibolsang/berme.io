import cover from "./art/cover.webp";
import coverPortrait from "./art/cover-portrait.webp";
import nail from "./art/nail.webp";
import nailPortrait from "./art/nail-portrait.webp";
import hill from "./art/hill.webp";
import hillPortrait from "./art/hill-portrait.webp";
import halfway from "./art/halfway.webp";
import halfwayPortrait from "./art/halfway-portrait.webp";
import rhythm from "./art/rhythm.webp";
import rhythmPortrait from "./art/rhythm-portrait.webp";
import pause from "./art/pause.webp";
import pausePortrait from "./art/pause-portrait.webp";
import question from "./art/question.webp";
import questionPortrait from "./art/question-portrait.webp";
import together from "./art/together.webp";
import togetherPortrait from "./art/together-portrait.webp";
import ewe from "./art/ewe.webp";
import ewePortrait from "./art/ewe-portrait.webp";

export const scenes = [
  {
    id: "cover",
    caption: "The last drop",
    dateline: "West Virginia",
    text: "The Bucket Brigade",
    body: "The pipe from the spring broke overnight. Soon the sheep will come up for a drink, and their trough is dry.",
    image: cover,
    portrait: coverPortrait,
    alt: "One last drop hangs from the pipe above a red bucket. A flock of sheep grazes on a distant ridge.",
  },
  {
    id: "nail",
    caption: "The brass nail",
    text: "“We need water up to that brass nail, June.”",
    body: "Granddad hands you his watch. “Count the splashes in the trough while I shut off the pipe at the spring.”",
    image: nail,
    portrait: nailPortrait,
    alt: "Granddad leans over the dry trough and points to a little brass nail in the wood.",
  },
  {
    id: "hill",
    caption: "The long climb",
    text: "The buckets wait for Ruth.",
    body: "Pulling together, you and Mr. Cole draw four buckets a minute from the well, but you hear only two splashes. It’s a long climb for your sister.",
    image: hill,
    portrait: hillPortrait,
    alt: "You’re June, in lilac. You and Mr. Cole pull on the same rope at the well. Four full red buckets wait in a row as Ruth, in yellow, climbs the steps to the trough.",
  },
  {
    id: "halfway",
    caption: "The middle step",
    text: "“Ruth, I’ll meet you halfway!”",
    body: "You leave the rope to Mr. Cole and take the upper steps, trading your empty bucket for Ruth’s full one.",
    image: halfway,
    portrait: halfwayPortrait,
    alt: "Ruth takes the empty bucket downhill. You carry the full one the rest of the way up.",
  },
  {
    id: "rhythm",
    caption: "Four splashes",
    text: "“Four splashes in a minute!”",
    body: "You’re so busy keeping up with Ruth that you hardly notice the row of full buckets is down to one.",
    image: rhythm,
    portrait: rhythmPortrait,
    alt: "You and Ruth exchange buckets halfway up the hill. Mr. Cole pulls alone. Just one full bucket stands beside him.",
  },
  {
    id: "pause",
    caption: "A look down the well",
    text: "Now Ruth has to wait for a bucket.",
    body: "Mr. Cole can draw three a minute on his own. Ruth’s been taking the fourth from the row beside the well, and now the row is gone.",
    image: pause,
    portrait: pausePortrait,
    alt: "Ruth bends over the rim of the well while Mr. Cole pulls. You wait halfway down the steps, an empty red bucket in your hand.",
  },
  {
    id: "question",
    caption: "Granddad’s question",
    dateline: "Granddad’s back from the spring.",
    text: "“Where do you need me?”",
    pauseOnArrival: true,
    image: question,
    portrait: questionPortrait,
    alt: "Granddad holds out his empty hands. You look up at him, one hand under your chin.",
  },
  {
    id: "together",
    caption: "Your answer",
    text: "“Take my place on the rope!”",
    body: "With Granddad pulling alongside Mr. Cole, a full bucket is ready each time Ruth gets back. You count four splashes every minute.",
    image: together,
    portrait: togetherPortrait,
    alt: "Granddad and Mr. Cole pull together on the same rope. Ruth starts up the steps with a full bucket as you pour another into the trough.",
  },
  {
    id: "ewe",
    caption: "The first drink",
    text: "The water just covers the nail.",
    body: "Then the first sheep takes a long drink, and there it is again.",
    image: ewe,
    portrait: ewePortrait,
    alt: "A sheep drinks from the trough. Ripples spread around the brass nail.",
  },
] as const;

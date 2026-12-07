import disc from "./art/cover.webp";
import discPortrait from "./art/cover-portrait.webp";
import projection from "./art/projection.webp";
import projectionPortrait from "./art/projection-portrait.webp";
import notice from "./art/notice.webp";
import noticePortrait from "./art/notice-portrait.webp";
import tables from "./art/tables.webp";
import tablesPortrait from "./art/tables-portrait.webp";
import nights from "./art/nights.webp";
import nightsPortrait from "./art/nights-portrait.webp";
import dividers from "./art/return.webp";
import dividersPortrait from "./art/return-portrait.webp";
import ellipse from "./art/ellipse.webp";
import ellipsePortrait from "./art/ellipse-portrait.webp";
import distance from "./art/distance.webp";
import distancePortrait from "./art/distance-portrait.webp";

// The jacket and the close-up of Gassendi’s second look share one impression.
export const solarDisc = {
  image: disc,
  portrait: discPortrait,
  alt: "Inside a pale solar disc, a black speck sits a little way from a fine graphite mark.",
};

export const coverScene = {
  id: "cover",
  art: "projection",
  caption: "Waiting for Mercury",
  dateline: "Paris · 7 November 1631",
  text: "A Spot on the Sun",
  body: "Other people’s work had told Pierre Gassendi when Mercury would cross the Sun. The planet was already a speck on his paper, and he was still waiting for it.",
  image: projection,
  portrait: projectionPortrait,
  alt: "A telescope set into a shutter casts a small disc of sunlight onto a sheet of paper in a dark room.",
};

// Kepler’s tables: https://www.sites.hps.cam.ac.uk/starry/keplertables.html
// Gassendi’s observing report: https://www.e-rara.ch/download/pdf/17753810.pdf
// Horrocks’s use of both measurements: https://doi.org/10.1017/S1743921305001225
export const scenes = [
  coverScene,
  {
    id: "nights",
    art: "nights",
    caption: "Tycho’s winter sky",
    dateline: "Hven · Tycho’s observatory",
    text: "Tycho Brahe’s observers filled their books one clear night at a time. By turning a few pages, Johannes Kepler could follow Mars through a whole winter.",
    image: nights,
    portrait: nightsPortrait,
    alt: "A sighting arm crosses the finely divided scale of Tycho’s wall quadrant in midnight ink.",
  },
  {
    id: "ellipse",
    art: "ellipse",
    caption: "The orbit of Mars",
    dateline: "Kepler’s working papers",
    text: "Trusting Tycho cost Kepler a beautiful idea. He’d pictured Mars moving in a perfect circle. The measurements fit an ellipse.",
    image: ellipse,
    portrait: ellipsePortrait,
    alt: "A pale compass circle and an ink ellipse part ways across a proof marked with observations of Mars.",
  },
  {
    id: "tables",
    art: "tables",
    caption: "The Rudolphine Tables",
    dateline: "Ulm · 1627",
    text: "Once Kepler put the orbits into tables, a stranger could work out where Mercury would be next Thursday, for the sheer pleasure of knowing.",
    image: tables,
    portrait: tablesPortrait,
    alt: "An elliptical pencil line runs across the ruled columns of a printed astronomical table.",
  },
  {
    id: "notice",
    art: "notice",
    caption: "An invitation to watch",
    dateline: "Kepler’s printed notice · 1629",
    text: "Kepler predicted Mercury would cross the Sun on 7 November 1631 and invited other astronomers to watch. Doubt was reason enough to bring a telescope.",
    image: notice,
    portrait: noticePortrait,
    alt: "Rows of dark printing run across a folded notice on pale sea-green paper.",
  },
  {
    id: "projection",
    art: "cover",
    caption: "The second look",
    dateline: "Paris · later that morning",
    text: "What finally convinced Gassendi was a sliver of blank paper. The speck had moved too far from his first mark to be a sunspot.",
    ...solarDisc,
  },
  {
    id: "return",
    art: "return",
    caption: "Gassendi’s measurement",
    dateline: "Gassendi’s observing report",
    text: "Gassendi reckoned a hundred Mercuries would fit across his paper Sun. By publishing that number, he gave someone else the use of his morning in Paris.",
    image: dividers,
    portrait: dividersPortrait,
    alt: "The points of open steel dividers touch two marks on a torn sheet of blue-green paper.",
  },
  {
    id: "distance",
    art: "distance",
    caption: "Horrocks’s distance to the Sun",
    dateline: "England · 1639",
    text: "Eight years later, Jeremiah Horrocks paired his own measurement of Venus with Gassendi’s of Mercury to estimate our distance from the Sun. How many people had it taken to see that far?",
    image: distance,
    portrait: distancePortrait,
    alt: "Two observation slips bear marks of different sizes. Pale sight lines reach from them to a distant point.",
  },
];

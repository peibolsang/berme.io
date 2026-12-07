import { restingPrint } from "./river-motion";

// Each pair registers two marks on adjoining prints, in normalized paper coordinates.
// The compositor carries the ink between those marks as the reader turns the page.
type Stroke = readonly [number, number, number, number];
type Match = readonly [Stroke, Stroke];

// Centers and half-extents of the painted marks in the two-row registration atlas.
export const stamps: readonly (readonly [number, number, number, number])[] = [
  [0.65365, 0.15332, 0.08919, 0.13379],
  [0.26302, 0.23926, 0.05208, 0.07813],
  [0.41406, 0.1416, 0.0319, 0.04785],
  [0.51042, 0.17285, 0.02214, 0.0332],
  [0.22526, 0.19922, 0.01367, 0.02051],
  [0.12695, 0.17676, 0.05078, 0.07617],
  [0.49544, 0.49707, 0.00977, 0.01465],
  [0.7194, 0.15332, 0.01888, 0.02832],
];

export const cuts: readonly (readonly [Match, Match])[] = [
  // The suspended crossing becomes the pencil stroke in the notebook.
  [
    [
      [0.544, 0.502, 0.9, 0.51],
      [0.387, 0.522, 0.606, 0.522],
    ],
    [
      [0.575, 0.15, 0.733, 0.15],
      [0.22, 0.24, 0.307, 0.24],
    ],
  ],
  // The ends of the pencil stroke open into the feet of the compass.
  [
    [
      [0.387, 0.522, 0.606, 0.522],
      [0.15, 0.74, 0.695, 0.69],
    ],
    [
      [0.22, 0.24, 0.307, 0.24],
      [0.387, 0.14, 0.44, 0.14],
    ],
  ],
  // The compass sets down its span on the stones.
  [
    [
      [0.15, 0.74, 0.695, 0.69],
      [0.14, 0.59, 0.845, 0.58],
    ],
    [
      [0.387, 0.14, 0.44, 0.14],
      [0.495, 0.172, 0.526, 0.172],
    ],
  ],
  // The row of stones is picked up as a mark on tracing paper.
  [
    [
      [0.14, 0.59, 0.845, 0.58],
      [0.224, 0.195, 0.61, 0.397],
    ],
    [
      [0.495, 0.172, 0.526, 0.172],
      [0.212, 0.195, 0.24, 0.195],
    ],
  ],
  // The lower tracing becomes the high-water surface; its mark becomes the traveler.
  [
    [
      [0.17, 0.48, 0.6, 0.55],
      [0.18, 0.47, 0.71, 0.55],
    ],
    [
      [0.59, 0.55, 0.615, 0.55],
      [0.183, 0.6, 0.207, 0.6],
    ],
  ],
  // High water contracts into the photograph, its witness into the pin.
  [
    [
      [0.34, 0.53, 0.73, 0.53],
      [0.33, 0.38, 0.7, 0.3],
    ],
    [
      [0.183, 0.6, 0.207, 0.6],
      [0.488, 0.495, 0.503, 0.495],
    ],
  ],
  // The kept photograph folds down to the map in the next reader's hands.
  [
    [
      [0.29, 0.4, 0.74, 0.29],
      [0.25, 0.52, 0.314, 0.49],
    ],
    [
      [0.27, 0.75, 0.7, 0.58],
      [0.64, 0.63, 0.88, 0.57],
    ],
  ],
];

export const vertex = `
attribute vec2 position;
uniform vec4 crop;
varying vec2 paper;
void main() {
  paper = crop.xy + (vec2(position.x, -position.y) * .5 + .5) * crop.zw;
  gl_Position = vec4(position, 0., 1.);
}`;

export const fragment = `
precision highp float;
varying vec2 paper;
uniform sampler2D firstPrint, nextPrint, inkRegister;
uniform float time, turn, scene;
uniform vec4 startMark, endMark, startDetail, endDetail;
uniform vec4 stampA, stampB;

// Express a point in the moving stroke's tangent/normal frame, then reconstruct
// its position on each original sheet. The surrounding paper anchors the edges.
void registerMark(vec4 from, vec4 to, inout vec2 a, inout vec2 b, inout float total) {
  vec4 mid = mix(from, to, turn);
  vec2 line = mid.zw - mid.xy;
  float along = dot(paper-mid.xy,line) / max(dot(line,line),.00001);
  vec2 normal = vec2(-line.y,line.x) / max(length(line),.001);
  float across = dot(paper-mid.xy,normal);
  vec2 nearest = mid.xy + clamp(along,0.,1.)*line;
  float distanceToMark = length((paper-nearest)*vec2(1.3,1.));
  float w = 1. / (.003 + distanceToMark*distanceToMark*5.);
  vec2 lineA = from.zw-from.xy, lineB = to.zw-to.xy;
  vec2 posA = from.xy + along*lineA + normalize(vec2(-lineA.y,lineA.x))*across;
  vec2 posB = to.xy + along*lineB + normalize(vec2(-lineB.y,lineB.x))*across;
  a += (posA-paper)*w;
  b += (posB-paper)*w;
  total += w;
}

// Top row: paper beneath each mark. Bottom row: the isolated, translucent pigment.
vec4 swatch(vec2 local, float index, float row) {
  vec2 within = clamp(local*.5+.5, .002, .998);
  return texture2D(inkRegister, (vec2(index,row) + within) / vec2(8.,2.));
}
vec4 liftStamp(vec4 ink, vec2 uv, vec4 box, float index) {
  vec2 local = (uv-box.xy) / box.zw;
  float inside = 1.-smoothstep(.92,1.,max(abs(local.x),abs(local.y)));
  return mix(ink, swatch(local,index,0.), inside);
}
vec2 drift(vec2 displacement) {
  // Keep the architecture and people rigid as their registered ink travels.
  return displacement / (1. + 24.*length(displacement));
}

${restingPrint}

void main() {
  if (turn == 0.) {
    gl_FragColor = gesture > .0001 ? restingColor() : texture2D(firstPrint,paper);
    return;
  }
  vec2 a = vec2(0.), b = vec2(0.);
  float total = 16.;
  registerMark(startMark, endMark, a, b, total);
  registerMark(startDetail, endDetail, a, b, total);
  vec2 edge = min(paper,1.-paper);
  float hold = smoothstep(0.,.12,min(edge.x,edge.y)) / total;
  vec2 uvA = paper + drift(a*hold);
  vec2 uvB = paper + drift(b*hold);
  vec4 oldInk = liftStamp(texture2D(firstPrint,uvA),uvA,stampA,scene);
  vec4 newInk = liftStamp(texture2D(nextPrint,uvB),uvB,stampB,scene+1.);
  // Uneven exposure follows the registered mark and the grain of the incoming ink.
  vec2 center = mix(startMark.xy, endMark.xy, turn);
  float exposure = .18 + .44*clamp(length((paper-center)*vec2(.9,1.)),0.,1.)
                       + .13*dot(newInk.rgb,vec3(.30,.59,.11));
  vec4 ground = mix(oldInk,newInk,smoothstep(exposure-.13,exposure+.14,turn));
  // Match-cut the actual paint: sun to hinge, hinge to sun, pin to the last sunset.
  vec2 flight = mix(stampA.xy,stampB.xy,turn);
  flight.y -= .032*sin(3.141593*turn);
  vec2 local = (paper-flight)/mix(stampA.zw,stampB.zw,turn);
  vec4 mark = mix(swatch(local,scene,1.),swatch(local,scene+1.,1.),turn);
  float inside = 1.-smoothstep(.96,1.,max(abs(local.x),abs(local.y)));
  gl_FragColor = vec4(mix(ground.rgb,mark.rgb,mark.a*inside),1.);
}`;

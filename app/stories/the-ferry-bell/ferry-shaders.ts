import { scenes } from "./scenes";

export const vertex = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = position;
  gl_Position = vec4(position * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const index = (id: (typeof scenes)[number]["id"]) => scenes.findIndex(scene => scene.id === id);

export const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D firstPrint, nextPrint, river;
uniform vec4 frameA, frameB, markA, markB;
uniform float aspect, turn;
uniform int shot;

const int bell = ${index("cover")}, cap = ${index("bend")}, oar = ${index("drawing")};
const int boat = ${index("loaves")}, paper = ${index("queue")}, beam = ${index("council")};
const int bridge = ${index("timber")}, bakery = ${index("bridge")}, rim = ${index("summer")};

vec2 middle(vec4 mark) { return .5 * (mark.xy + mark.zw); }
float fibre(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .11369, .13787));
  q += dot(q, q.yzx + 19.19);
  return fract((q.x + q.y) * q.z) - .5;
}

// The skyline appears inside the real lip of the bell. As the eye gets
// underneath it the mouth foreshortens less, then passes outside the frame.
vec3 opening(vec2 p, vec3 a, vec3 b, float grain) {
  float pass = smoothstep(.24, .93, turn);
  vec2 d = p - middle(markA);
  float r = length(markA.zw - markA.xy) * .49;
  float distance = length(d / vec2(1., mix(.232, .98, pass)));
  float edge = distance - r * (1. + 2.8 * pass * pass) + grain * .016;
  float light = smoothstep(.15, .41, turn);
  float softness = .006 + .12 * pass;
  float aperture = 1. - smoothstep(-softness, softness, edge);
  vec3 brass = vec3(.99, .61, .24) * (1. + grain * .5);
  a = mix(a, brass, .36 * light * exp(-abs(edge) * 55.));
  return mix(a, b, max(aperture * light, smoothstep(.68, .87, turn)));
}

// Intersect the eye ray with a solid length of timber. The far end lifts
// first. Rolling about the long axis exposes the darker face as it lands.
// The printed grain is fixed to the wood, so reversing a turn retraces it.
vec3 timber(vec2 p, vec2 centre, vec2 axis, float span, float t, vec3 paint) {
  float lift = smoothstep(.26, .44, turn) * (1. - smoothstep(.57, .74, turn));
  if (lift <= 0.) return paint;
  float arc = sin(3.141593 * t);
  float pitch = arc * (shot == bridge ? -.31 : .24);
  float roll = -.25 - (shot == bridge ? .63 : .42) * arc;
  vec3 u = vec3(axis * cos(pitch), sin(pitch));
  vec3 v = vec3(-axis.y, axis.x, 0.);
  vec3 w = cross(u,v);
  mat3 basis = mat3(u, v * cos(roll) + w * sin(roll), w * cos(roll) - v * sin(roll));
  vec2 lens = vec2(aspect, 1.) * .5;
  vec3 eye = -vec3(centre - lens, 1.2) * basis;
  vec3 ray = vec3(p - lens, 1.2) * basis;
  vec3 size = span * vec3(.5, shot == oar ? .012 : .041, shot == oar ? .007 : .019);
  vec3 front = (-size - eye) / (ray + .000001);
  vec3 back = (size - eye) / (ray + .000001);
  vec3 near = min(front, back), far = max(front, back);
  float hit = max(near.x, max(near.y, near.z));
  float exitZ = min(far.x, min(far.y, far.z));
  if (exitZ < hit) return paint;
  vec3 point = (eye + hit * ray) / size;
  vec2 grain = vec2(point.x, point.y + point.z);
  float dry = fibre(floor(grain * vec2(320., 29.))) + .6 * fibre(floor(grain * vec2(48., 22.)));
  float along = .5 + .5 * point.x;
  // Sample the painted timber itself along its length, including the
  // highlights where the carpenter and Tomás are holding the ends.
  vec4 source = shot == bridge ? markA : markB;
  vec2 tangent = source.zw - source.xy;
  vec2 st = mix(source.xy, source.zw, along) +
    vec2(-tangent.y, tangent.x) * (.034 * point.y + .009 * dry);
  st /= vec2(aspect, 1.);
  vec3 wood = shot == bridge ? texture2D(firstPrint, frameA.xy + frameA.zw * st).rgb :
                               texture2D(nextPrint, frameB.xy + frameB.zw * st).rgb;
  wood = mix(wood, vec3(1., .78, .43), .26) + .1 * dry;
  if (near.y == hit || near.x == hit) wood *= vec3(.81, .59, .54);
  if (shot != bridge) wood = mix(vec3(.4,.16,.24), wood, smoothstep(.13, .57, turn + .13 * along));
  return mix(paint, wood, lift * (.89 + .09 * dry));
}

vec3 transition(vec2 p, vec3 a, vec3 b, vec2 dest) {
  float tooth = dot(b - a, vec3(.3, .59, .11));
  float grain = fibre(floor(p * 820.));
  if (shot == bell) return opening(p, a, b, grain);

  float t = smoothstep(.29, shot == bridge ? .63 : .71, turn);
  vec2 centre = mix(middle(markA), middle(markB), t);
  vec2 start = markA.zw - markA.xy, finish = markB.zw - markB.xy;
  float span = mix(length(start), length(finish), t);
  // All the pairs run left to right, including the two opposite slopes
  // of the beam and the bridge. Rotate at full length through horizontal.
  float angle = mix(atan(start.y,start.x), atan(finish.y,finish.x), t);
  vec2 axis = vec2(cos(angle), sin(angle));
  vec2 d = p - centre;
  vec2 local = vec2(dot(d, axis), dot(d, vec2(-axis.y,axis.x))) / span;
  float radius = length(vec2(max(0., abs(local.x) - .44), local.y));
  float at;
  float feather = .13;

  if (shot == cap) {
    // Let the red wool survive the change from river blue to the table.
    float wool = smoothstep(.14, .44, a.r - max(a.g, a.b)) * (1. - smoothstep(.19, .37, radius));
    at = .419 + .16 * wool + .04 * d.y;
    feather = .083;
  } else if (shot == boat) {
    // The wake spreads away from the hull as the second shore comes in.
    at = .36 + .23 * (1. - smoothstep(.22, .39, radius)) - .035 * d.y;
    feather = .085;
  } else if (shot == paper) {
    float sheet = 1. - smoothstep(.19, .58, radius);
    at = .53 - .19 * sheet + .09 * clamp(local.x, -1., 1.);
  } else if (shot == bakery) {
    // Follow the rising smoke down to the bakery, then across the river.
    at = .45 + .22 * d.y + .08 * d.x;
    feather = .19;
  } else if (shot == rim) {
    // The bronze ellipse closes down to the silver waterline of the pail.
    float lip = length(local * vec2(2., 8.));
    at = .38 + .22 * (1. - smoothstep(.7, 1.65, lip));
    float glow = (1. - smoothstep(.01, .11, abs(lip - 1.))) *
      smoothstep(.24, .5, turn) * (1. - smoothstep(.5, .76, turn));
    a += glow * vec3(.6, .35, .15);
    b += glow * vec3(.52, .66, .72);
  } else if (shot == oar || shot == beam || shot == bridge) {
    at = .47 - .11 * clamp(local.x, -1., 1.) + .12 * d.y;
    if (shot == bridge) {
      // Cast a broken reflection on the empty bend. The market and the
      // crossing appear from the far bank towards us as the timber lands.
      vec3 bend = texture2D(river, dest).rgb;
      vec2 shadow = local - vec2(0., .17 - .08 * t);
      shadow.y += fibre(floor(p * vec2(55., 340.))) * .038;
      float distance = length(vec2(max(0., abs(shadow.x) - .42), shadow.y));
      bend *= 1. - vec3(.34, .27, .12) * (1. - smoothstep(.01,.1,distance));
      vec2 path = p - markB.xy;
      float along = dot(path, finish) / dot(finish, finish);
      float laid = .56 + .16 * clamp(along, 0., 1.);
      b = mix(bend, b, smoothstep(laid - .08, laid + .08, turn + grain * .02));
      at = .44 - .07 * clamp(local.x, -1., 1.) + .04 * d.y;
      feather = .092;
    }
  } else {
    // Hold the middle pail while the cart comes into view on either side.
    at = .4 + .25 * (1. - smoothstep(.41, 1.4, length(local - vec2(0.,.26)))) + .08 * d.x;
  }
  float ink = smoothstep(at - feather, at + feather, turn + .058 * tooth + .03 * grain);
  vec3 paint = mix(a, b, ink);
  if (shot == oar || shot == beam || shot == bridge) return timber(p, centre, axis, span, t, paint);
  return paint;
}

void main() {
  vec3 a = texture2D(firstPrint, frameA.xy + frameA.zw * uv).rgb;
  if (turn == 0.) { gl_FragColor = vec4(a, 1.); return; }
  vec2 dest = frameB.xy + frameB.zw * uv;
  vec3 b = texture2D(nextPrint, dest).rgb;
  gl_FragColor = vec4(transition(uv * vec2(aspect, 1.), a, b, dest), 1.);
}`;

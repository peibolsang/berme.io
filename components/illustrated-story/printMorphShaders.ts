// The two textures are pinned to corresponding landmarks on one moving mesh.
// Both the geometry and the order in which the ink changes follow the scroll.
export const vertex = `
attribute vec2 start, finish;
attribute vec3 surface;
uniform vec2 crop, centre;
uniform vec3 camera;
uniform float turn, material;
varying vec2 uvA, uvB;
varying vec3 chart;
void main() {
  uvA = start;
  uvB = finish;
  chart = surface;
  float t = smoothstep(0., 1., turn);
  float excursion = 4. * t * (1. - t);
  float u = surface.x, v = surface.y, subject = surface.z;
  float travel = t;
  if (material == 1.) travel += .12 * (.5 - v) * subject * excursion;
  vec2 p = mix(start, finish, travel);
  if (material == 2.) {
    float ridge = 1. - abs(2. * u - 1.);
    p.y -= .065 * ridge * subject * excursion;
    p.x += .032 * (1. - v) * ridge * subject * excursion;
  }
  if (material == 5.) {
    // Let the wet edges gather around the centre of the felt before it lands.
    p.y += .012 * sin(3.14159265 * u) * (1. - 2. * v) * subject * excursion;
  }
  float zoom = 1. + camera.z * excursion;
  vec2 reach = .5 * crop * (1. - 1. / zoom);
  vec2 aim = clamp((camera.xy - centre) * excursion, -reach, reach);
  vec2 frame = (p - centre - aim) * zoom / crop;
  gl_Position = vec4(frame * vec2(2., -2.), 0., 1.);
}`;

export const fragment = `
precision highp float;
uniform sampler2D firstPrint, nextPrint;
uniform float turn, material, aspect;
uniform vec4 marksA, marksB;
varying vec2 uvA, uvB;
varying vec3 chart;

// Magnify the blank paper between the pencil and Mercury, then lay the
// dividers on those very points. A similarity transform keeps the Sun round.
vec3 measureGap() {
  vec2 metric = vec2(aspect, 1.);
  vec2 a = (marksA.zw - marksA.xy) * metric, b = (marksB.zw - marksB.xy) * metric;
  vec2 ca = .5 * (marksA.xy + marksA.zw), cb = .5 * (marksB.xy + marksB.zw);
  float t = smoothstep(0., 1., turn);
  float span = exp(mix(log(length(a)), log(length(b)), t));
  float angleA = atan(a.y,a.x), angleB = atan(b.y,b.x);
  float angle = angleA + t * atan(sin(angleB-angleA), cos(angleB-angleA));
  vec2 axis = vec2(cos(angle),sin(angle));
  vec2 delta = (uvA - mix(ca,cb,t)) * metric;
  vec2 local = vec2(dot(delta,axis), dot(delta,vec2(-axis.y,axis.x))) / span;
  vec2 paper = ca + (a * local.x + vec2(-a.y,a.x) * local.y) / metric;
  vec2 tool = cb + (b * local.x + vec2(-b.y,b.x) * local.y) / metric;
  float nearSpan = length(vec2(max(0., abs(local.x) - .5), local.y)) * span;
  float focus = 1. - smoothstep(.04, .28, nearSpan);
  tool = mix(uvA, tool, focus);
  float ink = smoothstep(.22 + .26 * focus, .63 + .24 * focus, turn);
  return mix(texture2D(firstPrint,paper).rgb, texture2D(nextPrint,tool).rgb, ink);
}

void main() {
  vec3 a = texture2D(firstPrint, uvA).rgb;
  if (turn == 0.) { gl_FragColor = vec4(a, 1.); return; }
  if (material == 3.) { gl_FragColor = vec4(measureGap(), 1.); return; }
  vec3 b = texture2D(nextPrint, uvB).rgb;
  float subject = smoothstep(.32, .94, chart.z);
  float u = chart.x, v = chart.y;
  float at;
  if (material == 1.) {
    // The lines of the printed notice take ink a row at a time.
    at = mix(.47, .24 + .34 * v + .17 * u, subject);
  } else if (material == 2.) {
    // The crease opens from its spine onto Gassendi’s sheet.
    at = mix(.44 - .12 * uvB.y, .35 + .29 * abs(2. * u - 1.), subject);
  } else if (material == 4.) {
    // The marks settle onto the slips before the steel tapers into the far point.
    at = mix(.38 + .06 * uvB.y, .36 + .36 * u, subject);
  } else if (material == 5.) {
    at = mix(.36 + .10 * uvB.y, .70 - .26 * abs(2. * v - 1.) - .09 * u, subject);
  } else {
    // Carry the eye along the tube, the quadrant or the orbit.
    at = mix(.34 + .11 * uvB.x, .69 - .30 * u + .07 * v, subject);
  }
  float tooth = dot(b - a, vec3(.30, .59, .11)) * .055;
  vec3 pigment = mix(a, b, smoothstep(at - .16, at + .16, turn + tooth));
  if (material == 2.) {
    float ridge = 1. - abs(2. * u - 1.);
    float fold = (.5 - smoothstep(.49, .51, u)) * .17 * ridge;
    pigment *= 1. + fold * subject * sin(3.14159265 * turn);
  }
  gl_FragColor = vec4(pigment, 1.);
}`;

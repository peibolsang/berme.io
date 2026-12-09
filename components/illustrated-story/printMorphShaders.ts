// The two textures are pinned to corresponding landmarks on one moving mesh.
// Both the geometry and the order in which the ink changes follow the scroll.
export const vertex = `
attribute vec2 start, finish;
attribute vec3 surface;
uniform vec2 crop, centre;
uniform vec3 camera;
uniform vec4 foci;
uniform float magnification;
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
  if (magnification > 1. && material != -1. && material != 9.) {
    // Register the close-up in the wide shot's units before moving the lens.
    // At the last frame the incoming print is exactly at its native scale.
    vec2 offset = mix(start - foci.xy, (finish - foci.zw) / magnification, t);
    p = mix(foci.xy, foci.zw, t) + offset * pow(magnification, t);
  }
  if (material == 8.) {
    // The near eave passes overhead before we settle under the canvas.
    float roof = (1. - smoothstep(.06, .52, v)) * excursion;
    p.x += .23 * smoothstep(.715, .91, start.x) * roof;
    p.y -= .14 * smoothstep(.58, .73, start.x) * roof;
  }
  if (material == 7.) {
    // The part touching the earth settles first. The free tip follows it
    // down, and the fabric shortens in perspective as it slips away.
    float fall = smoothstep(0., 1., turn + .16 * (.5 - u) * excursion);
    p = mix(start, finish, vec2(t, fall));
  }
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
uniform vec4 foci;
uniform vec2 horizon;
uniform float magnification;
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

// Signed distance to one edge of the opening in native image coordinates.
float insideEdge(vec2 a, vec2 b, vec2 p) {
  vec2 metric = vec2(aspect, 1.);
  vec2 edge = (b - a) * metric, w = (p - a) * metric;
  return (edge.x * w.y - edge.y * w.x) / length(edge);
}

vec3 throughLight() {
  float t = smoothstep(0., 1., turn);
  vec2 aim = mix(foci.xy, foci.zw, t);
  float nearScale = pow(magnification, t);
  vec2 room = foci.xy + (uvA - aim) / nearScale;
  float edge = min(min(insideEdge(marksA.xy, marksA.zw, room), insideEdge(marksA.zw, marksB.xy, room)),
                   min(insideEdge(marksB.xy, marksB.zw, room), insideEdge(marksB.zw, marksA.xy, room)));
  // The far painting advances more slowly. Its first marks only resolve
  // inside the light, while the actual roof and jambs travel past the lens.
  float depth = smoothstep(0., .89, turn);
  float farScale = mix(aspect > 1. ? .43 : .31, 1., depth);
  vec2 farAim = mix(foci.xy, foci.zw, depth);
  // Magnify locally about the sun while keeping the four paper edges in
  // register. The counterweight and its shadow enter the opening only once.
  vec2 side = step(farAim, uvA);
  vec2 span = mix(farAim, 1. - farAim, side);
  vec2 farSpan = mix(foci.zw, 1. - foci.zw, side);
  vec2 u = abs(uvA - farAim) / span;
  vec2 paper = foci.zw + (2. * side - 1.) * farSpan * u / (u + (1. - u) * farScale * farSpan / span);
  float opening = smoothstep(0., .002 / nearScale + .00035, edge);
  float reveal = smoothstep(.10, .53, turn) * opening;
  return mix(texture2D(firstPrint, room).rgb, texture2D(nextPrint, paper).rgb, reveal);
}

void main() {
  vec3 a = texture2D(firstPrint, uvA).rgb;
  if (turn == 0.) { gl_FragColor = vec4(a, 1.); return; }
  if (material == 9.) { gl_FragColor = vec4(throughLight(), 1.); return; }
  if (material == 3.) { gl_FragColor = vec4(measureGap(), 1.); return; }
  vec3 b = texture2D(nextPrint, uvB).rgb;
  if (material == -1. && magnification > 1.) {
    // Follow the floor into the close-up while the strip moves independently.
    float t = smoothstep(0., 1., turn);
    vec2 aim = mix(foci.xy, foci.zw, t);
    float groundLine = mix(horizon.x, horizon.y, t);
    vec2 floorUV = vec2(foci.x, horizon.x) + (uvA - vec2(aim.x, groundLine)) / pow(magnification, t);
    vec3 floorInk = texture2D(firstPrint, floorUV).rgb;
    b = texture2D(nextPrint, uvB + vec2(0., horizon.y - groundLine)).rgb;
    float at = mix(.68, .43, smoothstep(.1, .9, uvB.y));
    gl_FragColor = vec4(mix(floorInk, b, smoothstep(at - .16, at + .16, turn)), 1.);
    return;
  }
  if (magnification > 1.) {
    // Resolve the fine grain at the camera's aim first. The surrounding
    // strokes keep their ink while the lens carries them past the frame.
    float distanceToAim = length((uvB - foci.zw) * vec2(aspect, 1.));
    float at = mix(.38, .68, smoothstep(.03, .8, distanceToAim));
    float ink = smoothstep(at - .12, at + .12, turn);
    gl_FragColor = vec4(mix(a, b, ink), 1.);
    return;
  }
  if (material == -1.) {
    gl_FragColor = vec4(mix(a, b, smoothstep(.10, .95, turn)), 1.);
    return;
  }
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
  } else if (material == 6.) {
    // The light cast inside the folded shelter goes out first. Its blue
    // outer face keeps its pigment as the eave rolls up into the curl.
    float blue = smoothstep(.075, .23, a.b - a.r);
    at = mix(.42, mix(.13, .43 + .12 * u, blue), subject);
  } else if (material == 7.) {
    // Keep the underside visible through the descent. Transfer its pigment
    // to the path as each part of the curl reaches the ground.
    at = .79 + .17 * u;
  } else {
    // Carry the eye along the tube, the quadrant or the orbit.
    at = mix(.34 + .11 * uvB.x, .69 - .30 * u + .07 * v, subject);
  }
  float tooth = dot(b - a, vec3(.30, .59, .11)) * .055;
  float edge = material == 7. ? .035 : material == 6. ? .07 : .16;
  vec3 pigment = mix(a, b, smoothstep(at - edge, at + edge, turn + tooth));
  if (material == 2.) {
    float ridge = 1. - abs(2. * u - 1.);
    float fold = (.5 - smoothstep(.49, .51, u)) * .17 * ridge;
    pigment *= 1. + fold * subject * sin(3.14159265 * turn);
  }
  gl_FragColor = vec4(pigment, 1.);
}`;

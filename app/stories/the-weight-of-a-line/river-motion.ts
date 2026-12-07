// The reference holds each drawing for about ten 60 Hz recording frames. Its
// paper stays registered while short sets of line and paint impressions repeat.
export const drawingsPerSecond = 6;
export const restingPrint = `
uniform float gesture;
uniform sampler2D detailMap;
uniform vec4 detailBox;

const vec2 printSize = vec2(768.,512.);
const vec2 one = 1. / printSize;

float hash(vec2 p) {
  vec3 v = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v += dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}

// A mark has width and a continuous interior. Neighbouring paper fibres see
// the same brush pressure; there is no per-pixel, per-frame grain generator.
float field(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return 2.*mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y)-1.;
}

vec3 stock() {
  if (scene<.5) return vec3(251.,227.,187.)/255.;
  if (scene<1.5) return vec3(250.,215.,167.)/255.;
  if (scene<3.5) return vec3(250.,219.,178.)/255.;
  if (scene<5.5) return vec3(248.,216.,177.)/255.;
  return vec3(246.,212.,170.)/255.;
}

float subjectCoverage() {
  // The cut masks distinguish the face of the map, vellum, photograph and
  // brass from their surroundings. Sample their stationary silhouettes.
  if (scene<.5 || abs(scene-3.)<.5) return 0.;
  vec2 uv=(paper-detailBox.xy)/detailBox.zw;
  if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return 0.;
  return texture2D(detailMap,uv).a;
}

vec3 impression(float n) {
  // Unequal pressure, pigment load, and warmth across four exposures.
  if (n<1.) return vec3(-.69,.13,.78);
  if (n<2.) return vec3(.81,-.83,-.46);
  if (n<3.) return vec3(-.24,.87,-.71);
  return vec3(.38,-.20,.52);
}

float paintAmount(vec3 rgb,vec3 sheet) {
  return length((rgb-sheet)*vec3(.80,1.,.80));
}

vec4 restingColor() {
  vec2 q=paper*printSize;
  float tick=floor(mod(time,8.)*${drawingsPerSecond.toFixed(1)}+.0001);
  float registration=mod(tick+scene,4.);
  vec3 pose=impression(registration);
  vec3 ochrePose=impression(mod(tick+scene+2.,4.));
  float two=mod(tick+scene,2.)*2.-1.;
  float three=mod(tick+scene,3.)-1.;
  vec2 sheetSeed=vec2(11.7,6.1)*scene;
  vec3 sheet=stock();
  vec3 original=texture2D(firstPrint,paper).rgb;

  // Recover the boundary normal from ink coverage. Positive pressure widens
  // an existing stroke on both sides; a light hand reveals paper on its rim.
  vec3 left=texture2D(firstPrint,paper-vec2(one.x,0.)*1.35).rgb;
  vec3 right=texture2D(firstPrint,paper+vec2(one.x,0.)*1.35).rgb;
  vec3 up=texture2D(firstPrint,paper-vec2(0.,one.y)*1.35).rgb;
  vec3 down=texture2D(firstPrint,paper+vec2(0.,one.y)*1.35).rgb;
  float ink=paintAmount(original,sheet);
  vec2 gradient=vec2(paintAmount(right,sheet)-paintAmount(left,sheet),
                     paintAmount(down,sheet)-paintAmount(up,sheet));
  float edge=length(gradient);
  vec2 normal=gradient/max(edge,.065);
  float deposit=smoothstep(.035,.255,ink+.7*edge);
  float silhouette=subjectCoverage();
  float blue=smoothstep(-.06,.12,original.b-original.r);
  vec3 wash=mix(ochrePose,pose,blue);
  float pressure=mix(pose.x,two*.74,silhouette*.52);

  // Local tangles of lines vary together, with no displacement of the frame.
  // Limit rigid subjects to a fraction of a working pixel at their centres.
  vec2 brush=q*.048+sheetSeed;
  vec2 offset=vec2(field(brush+vec2(9.2,3.8)*registration),
                   field(brush+vec2(6.7,15.2)*registration+28.));
  float sharpEdge=smoothstep(.22,.62,max(length(right-left),length(down-up)));
  vec2 shift=offset*(.44+.42*deposit);
  shift+=normal*(.48*pressure+.27*field(brush*.63+registration*4.9))*(1.-.56*sharpEdge);
  vec2 radial=(paper-stampA.xy)*printSize;
  float stamp=1.-smoothstep(.85,1.12,length((paper-stampA.xy)/stampA.zw));
  shift+=radial*(.011*pose.x*stamp);
  vec3 inked=mix(original,texture2D(firstPrint,paper+shift*one*deposit).rgb,.95-.14*sharpEdge);

  // Keep the density changes attached to brush shapes. Pooling spreads into
  // neighbouring strokes on one drawing and draws back on the next. The two
  // overlapping washes load independently; the sheet never flashes as a unit.
  vec2 grain=vec2(.91*q.x+.41*q.y,-.41*q.x+.91*q.y);
  float broad=field(q/vec2(51.,43.)+sheetSeed);
  float broken=field(grain/vec2(20.,6.5)+sheetSeed+23.);
  float pool=field(grain/vec2(34.,14.)+sheetSeed+7.);
  float fringe=smoothstep(-.20,.42,pool+.24*wash.x)-smoothstep(-.20,.42,pool);
  vec3 stain=(texture2D(firstPrint,paper+one*vec2(8.,3.)).rgb+
              texture2D(firstPrint,paper-one*vec2(8.,3.)).rgb)*.5;
  float pooling=clamp(dot(stain-original,vec3(.30,.59,.11))*8.,-.65,.65);
  float density=.034*wash.y + .12*broad*wash.z + .053*broken*three + .14*fringe + .055*pooling*two;
  vec3 laid=inked-clamp(sheet-inked,vec3(-.30),vec3(.78))*density;
  float hue=(wash.z*.48+broad*two*.53+pool*three*.35);
  laid+=vec3(.017,-.005,-.019)*hue;
  vec3 nearby=(left+right+up+down)*.25;
  laid+=clamp(original-nearby,-.10,.10)*(.31*two+.21*pool*wash.x);

  // Even the pale vellum carries a little colour. Its unmarked grain remains
  // sharp and stationary beside the denser, visibly changing paint.
  vec3 pale=original+vec3(.004,.006,.008)*broad*three;
  vec3 color=mix(pale,laid,deposit);
  return vec4(mix(original,color,gesture),1.);
}
`;

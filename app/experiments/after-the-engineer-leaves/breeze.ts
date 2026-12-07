// Rectangles and hinges on the landscape and portrait printing proofs.
export type BreezeCut = {
  box: [number, number, number, number];
  hinge: [number, number];
};

export const breezeCuts: Record<string, BreezeCut> = {
  pattern: { box: [544, 102, 127, 86], hinge: [569, 135] },
  "pattern-portrait": { box: [226, 135, 192, 106], hinge: [263, 170] },
  satchel: { box: [377, 272, 49, 23], hinge: [383, 286] },
  "satchel-portrait": { box: [68, 602, 65, 26], hinge: [75, 621] },
  "carry-on": { box: [436, 161, 39, 39], hinge: [444, 168] },
  "carry-on-portrait": { box: [178, 166, 40, 39], hinge: [188, 174] },
};

// Register the moving edge against its painted ground in both editions.
export const breezeInk = `
vec3 liftSwatch(vec3 room,sampler2D print,sampler2D cut,vec2 uv) {
  if(breezeStrength<=0. || breezeBox.z<=0.)return room;
  vec2 p=uv*proofSize,q=(p-breezeBox.xy)/breezeBox.zw;
  if(any(lessThan(q,vec2(-.35))) || any(greaterThan(q,vec2(1.35))))return room;
  // The left seam bears the weight. The whole outer edge rolls up off the
  // pattern, foreshortening the fabric and opening a contact shadow below it.
  float sweep=gesture(clock,5.4)*breezeStrength;
  float free=smoothstep(.18,.93,q.x)*(.70+.30*smoothstep(.12,.84,q.y));
  float raised=free*sweep;
  vec2 source=p+vec2(7.5,20.)*raised;
  vec2 at=(source-breezeBox.xy)/breezeBox.zw;
  vec4 oldCut=inside(q)?texture2D(cut,q):vec4(0.);
  vec4 newCut=inside(at)?texture2D(cut,at):vec4(0.);
  float oldCoverage=clamp((oldCut.a*255.-128.)/127.,0.,1.);
  float newCoverage=clamp((newCut.a*255.-128.)/127.,0.,1.);
  vec3 original=texture2D(print,uv).rgb;
  vec3 moving=texture2D(print,source/proofSize).rgb*(1.-.09*raised);
  vec3 result=room+newCoverage*(moving-original)+max(0.,oldCoverage-newCoverage)*(oldCut.rgb-original);
  vec2 shadowAt=at-vec2(2.5,6.)*raised/breezeBox.zw;
  float shade=inside(shadowAt)?clamp((texture2D(cut,shadowAt).a*255.-128.)/127.,0.,1.):0.;
  return result*(1.-.21*shade*(1.-newCoverage)*raised);
}
`;

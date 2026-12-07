export const deskInset = 114 / 1672;

// Each box is a close registration of the pencil on its original print.
// The two pivots sit where the painted shaft disappears under the fingers.
export const deskPencilPrints = [
  { box: [240, 276, 70, 90], top: [280.0, 309.5], bottom: [266.1, 333.0] },
  { box: [235, 583, 70, 91], top: [277.6, 611.3], bottom: [258.5, 640.0] },
];

export const sharedDesk = `
vec3 restingPencil(sampler2D print,sampler2D cut,vec3 room,vec2 uv,float strength) {
  bool tall=proofSize.y>proofSize.x;
  vec4 box=tall?vec4(${deskPencilPrints[1].box.join(",")}):vec4(${deskPencilPrints[0].box.join(",")});
  vec2 p=uv*proofSize,q=(p-box.xy)/box.zw;
  float beat=gesture(clock,4.6)*strength;
  if(beat<=0. || !inside(q) || q.y<.047 || q.y>.96)return room;
  bool upper=p.y<(tall?625.:322.);
  vec2 pivot=upper
    ?(tall?vec2(${deskPencilPrints[1].top.join(",")}):vec2(${deskPencilPrints[0].top.join(",")}))
    :(tall?vec2(${deskPencilPrints[1].bottom.join(",")}):vec2(${deskPencilPrints[0].bottom.join(",")}));
  // A small roll between his planted fingers. The last few millimetres
  // under the grip are pinned, so neither end lifts off the painted hand.
  float angle=-.125*beat*smoothstep(1.,8.,abs(p.y-pivot.y));
  vec2 src=pivot+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(p-pivot);
  vec2 at=clamp((src-box.xy)/box.zw,vec2(.02),vec2(.98));
  vec3 fixedInk=texture2D(cut,vec2(q.x,.5+.5*q.y)).rgb;
  vec3 movedInk=texture2D(cut,vec2(at.x,.5+.5*at.y)).rgb;
  if(fixedInk.r+fixedInk.b+movedInk.r+movedInk.g==0.)return room;
  vec3 bare=texture2D(cut,vec2(q.x,.5*q.y)).rgb;
  vec3 base=mix(room,bare,max(fixedInk.r,fixedInk.b))*(1.-movedInk.g);
  vec3 pigment=texture2D(print,src/proofSize).rgb;
  return mix(room,mix(base,pigment,movedInk.r),smoothstep(0.,.16,beat));
}
`;

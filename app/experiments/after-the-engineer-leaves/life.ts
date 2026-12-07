import { pencilPrints } from "./pencil-stroke";

// All positions are in the coordinates of the original printing proofs.
export const life = `
bool inside(vec2 q) { return all(greaterThanEqual(q,vec2(0.))) && all(lessThanEqual(q,vec2(1.))); }
vec4 localInk(sampler2D atlas,vec2 xy,vec4 box,vec4 region) {
  if(box.z<=0.) return vec4(0.);
  vec2 q=(xy-box.xy)/box.zw;
  if(!inside(q))return vec4(0.);
  return texture2D(atlas,region.xy+q*region.zw);
}
vec3 lay(vec3 paper, vec4 ink){return ink.rgb+paper*(1.-ink.a);}

// Each pose is the native forearm and nib rotated around the same elbow pin.
vec4 writerPose(sampler2D atlas,vec2 q,float frame) {
  return texture2D(atlas,(q+vec2(mod(frame,4.),floor(frame/4.)))*.25);
}
vec3 writeAtDoor(vec3 room,sampler2D atlas,vec2 uv,float strength) {
  vec4 box=proofSize.y>proofSize.x?vec4(145.,569.,62.,33.):vec4(454.,211.,59.,36.);
  vec2 q=(uv*proofSize-box.xy)/box.zw;
  if(strength<=0. || !inside(q))return room;
  float t=fract(clock/4.8);
  float first=smoothstep(.04,.29,t)*(1.-smoothstep(.33,.51,t));
  float second=smoothstep(.46,.69,t)*(1.-smoothstep(.73,.95,t));
  float frame=15.*clamp((first+.704*second)*strength,0.,1.);
  vec4 pose=mix(writerPose(atlas,q,floor(frame)),writerPose(atlas,q,ceil(frame)),fract(frame));
  float movingInk=clamp((pose.a*255.-128.)/127.,0.,1.);
  return mix(room,pose.rgb,movingInk*smoothstep(0.,1.,frame));
}
vec3 turnSheet(vec3 print,sampler2D objects,vec2 p,float scene,float strength,
               vec4 box,vec4 ground,vec4 ink,vec4 hold) {
  vec2 q=(p-box.xy)/box.zw;
  if(any(lessThan(q,vec2(-.35))) || any(greaterThan(q,vec2(1.35))))return print;
  bool tall=proofSize.y>proofSize.x;
  vec2 lookup=p;
  float travel,tone,shadow;
  if(scene==2.) {
    // Fold the upper panel down about its painted crease. The lower half,
    // the reader's fingertips and the cup stay on their original plate.
    float crease=(tall?352.:348.)+.064*(p.x-(tall?59.:68.));
    if(p.y>=crease)return print;
    travel=gesture(clock,5.1)*strength;
    float height=(crease-p.y)/(1.-.40*travel);
    lookup+=vec2(-.16,-.40)*height*travel;
    tone=.12*travel;
    shadow=0.;
  } else {
    // Her fingers hold the left corner. The broad free edge peels up from
    // the pile and casts a narrow shadow on the next sheet.
    float free=pow(clamp((q.x-.06)/.90,0.,1.),1.35);
    travel=gesture(clock-.16*free,4.9)*strength*free;
    lookup+=vec2(2.,16.8)*travel;
    tone=.095*travel;
    shadow=.13*travel;
  }
  if(travel<=.0001)return print;
  vec4 original=localInk(objects,p,box,ink);
  vec4 page=localInk(objects,lookup,box,ink);
  vec3 backing=lay(print,localInk(objects,p,box,ground));
  float held=localInk(objects,p,box,hold).a;
  vec3 room=mix(print,backing,original.a);
  float shade=localInk(objects,lookup-vec2(1.,5.)*travel,box,ink).a;
  room*=1.-shadow*shade*(1.-page.a);
  page.rgb*=1.-tone;
  return mix(print,lay(room,page),(1.-held)*smoothstep(0.,1.4,length(lookup-p)));
}

float clothCoverage(vec3 c) {
  return smoothstep(.19,.32,c.r-c.g)*(1.-smoothstep(.44,.62,c.g));
}
vec3 billow(vec3 room,sampler2D print,vec2 p,float strength) {
  bool tall=proofSize.y>proofSize.x;
  // The cut edge is against the sunlit floor. Let the red cloth travel
  // outward over that floor, with the first fold anchored at the counter.
  float fall=p.y-(tall?319.:305.);
  if(fall<0.)return room;
  float free=smoothstep(0.,tall?74.:110.,fall);
  float across=smoothstep(tall?153.:350.,tall?246.:477.,p.x);
  float wave=gesture(clock-min(fall,185.)*.006,5.4)*strength*free*across;
  if(wave<=.0001)return room;
  vec2 source=p-(tall?vec2(9.,-21.):vec2(22.,-7.))*wave;
  vec3 carried=texture2D(print,source/proofSize).rgb;
  float pigment=clothCoverage(carried);
  return mix(room,carried*(1.+.046*wave),pigment);
}

vec3 followChair(vec3 print,sampler2D objects,vec2 p,float strength,vec4 box,vec4 ground,vec4 ink) {
  if(any(lessThan(p,box.xy-vec2(24.))) || any(greaterThan(p,box.xy+box.zw+vec2(24.))))return print;
  bool tall=proofSize.y>proofSize.x;
  vec2 elbow=tall?vec2(318.,534.):vec2(672.,222.);
  vec2 nib=tall?vec2(${pencilPrints[1].chair[0].join(",")}):vec2(${pencilPrints[0].chair[0].join(",")});
  vec2 bend=tall?vec2(${pencilPrints[1].chair[7].join(",")}):vec2(${pencilPrints[0].chair[7].join(",")});
  vec2 end=tall?vec2(${pencilPrints[1].chair[8].join(",")}):vec2(${pencilPrints[0].chair[8].join(",")});
  float stroke=gesture(clock,5.2)*strength;
  // Follow the bend down to the inside of the chair leg. Rotate the hand
  // with the pencil about the elbow, leaving the drawn line on the board.
  vec2 target=mix(mix(nib,bend,stroke),mix(bend,end,stroke),stroke);
  vec2 lever=nib-elbow,aim=target-elbow;
  float turn=atan(lever.x*aim.y-lever.y*aim.x,dot(lever,aim));
  mat2 rotate=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
  vec2 advance=aim-rotate*lever;
  float joint=smoothstep(4.,38.,dot(p-elbow,normalize(lever)));
  float theta=-turn*joint;
  vec2 source=elbow+mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*(p-elbow-advance*joint);
  vec4 hand=localInk(objects,source,box,ink);
  vec3 board=lay(print,localInk(objects,p,box,ground));
  return mix(print,lay(board,hand),smoothstep(0.,.9,length(source-p)));
}

vec3 sceneLife(vec3 rgb,sampler2D print,sampler2D objects,vec2 uv,float scene,float strength,
               vec4 sheetBox,vec4 sheetGround,vec4 sheetInk,vec4 sheetHold,
               vec4 gripBox,vec4 gripGround,vec4 gripInk) {
  if(strength<=0.)return rgb;
  vec2 p=uv*proofSize;
  if(scene==2. || scene==3.)return turnSheet(rgb,objects,p,scene,strength,sheetBox,sheetGround,sheetInk,sheetHold);
  if(scene==5.)return billow(rgb,print,p,strength);
  if(scene==6.)return followChair(rgb,objects,p,strength,gripBox,gripGround,gripInk);
  return rgb;
}
`;

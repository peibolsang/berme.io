import { pencilPrints, pencilStations } from "./pencil-stroke";

const [wide, tall] = pencilPrints;
const vector = (p: readonly number[]) => `vec2(${p.map((n) => n.toFixed(3)).join(",")})`;

export const graphite = `
float pageMargin(vec2 p,vec2 a,vec2 b,vec2 c,vec2 d) {
  return min(min(side(a,b,p),side(b,c,p)),min(side(c,d,p),side(d,a,p)));
}
float graphiteDensity(vec2 p,float width,float grain) {
  float nearest=1000.,along=0.;
  for(int i=1;i<${pencilStations};i++){
    vec3 a=stroke[i-1],b=stroke[i];
    if(a.z>=penLength)break;
    vec2 span=b.xy-a.xy;
    float drawn=clamp((penLength-a.z)/(b.z-a.z),0.,1.);
    float t=clamp(dot(p-a.xy,span)/max(.0001,dot(span,span)),0.,drawn);
    float d=distance(p,a.xy+t*span);
    if(d<nearest){nearest=d;along=mix(a.z,b.z,t);}
  }
  float pressure=width*(.72+.28*smoothstep(0.,.07,min(along,1.-along)))+grain*.14;
  float aa=clamp(pixelProof*.66,.23,.69);
  return (1.-smoothstep(pressure-aa,pressure+aa,nearest))*smoothstep(0.,.014,penLength);
}
// Each registration texture contains the paper ink above the cut for the working pair.
vec2 inkRegister(vec2 uv,float rows){
  return (.5+clamp(uv,0.,1.)*(vec2(256.,rows)-1.))/vec2(proofSize.x,proofSize.y+rows);
}
vec2 workingPair(sampler2D plate,vec2 uv,float rows){
  vec2 texel=vec2(0.,rows)+uv*proofSize;
  return texture2D(plate,texel/vec2(proofSize.x,proofSize.y+rows)).rg;
}
// The floor shadow opens up the second room, followed by its window light.
// Both empty prints keep their native framing, even when the portrait desk travels
// from the foot of the image to the window in its upper third.
vec3 studio(vec2 ua,vec2 ub){
  vec3 from=texture2D(inkA,ua).rgb,to=texture2D(inkB,ub).rgb;
  float shade=1.-dot(to,vec3(.30,.57,.13));
  float across=clamp(.64*(1.-ub.y)+.31*ub.x-.24*shade,0.,1.);
  float light=.30+.49*across;
  return mix(from,to,smoothstep(light-.065,light+.065,join));
}
vec2 footOnFloor(vec2 before,vec2 after,float pose){
  vec2 desk=(cropA.xy+(after/proofSize-cropB.xy)/cropB.zw*cropA.zw)*proofSize;
  return mix(before,desk,pose);
}
float contactShadow(vec2 p,vec2 toe,float reach){
  vec2 d=p-toe;
  float u=clamp(d.x/reach,0.,1.);
  float along=smoothstep(-3.,2.,d.x)*(1.-smoothstep(.6,1.,u));
  float width=mix(1.2,3.8,u);
  return along*(1.-smoothstep(width,width+1.6+u*1.5,abs(d.y-d.x*.18)));
}
vec3 redrawRoom(vec3 a,vec3 b,vec2 ua,vec2 ub){
  vec2 p=ua*proofSize, before=registeredA*proofSize, after=registeredB*proofSize;
  bool tall=proofSize.y>proofSize.x;
  vec2 nib=tall?${vector(tall.chair[0])}:${vector(wide.chair[0])};
  vec2 receiving=tall?${vector(tall.plan.at(-1)!)}:${vector(wide.plan.at(-1)!)};

  vec4 grip=localInk(tableA,before,gripBoxA,gripInkA);
  if(dot(penGesture,penGesture)>.0001 && all(lessThan(abs(p-nib),vec2(95.,53.)))) {
    vec2 wrist=tall?vec2(318.,534.):vec2(672.,222.);
    float flex=smoothstep(12.,51.,dot(p-wrist,vec2(.88,-.47)));
    vec4 ground=localInk(tableA,before,gripBoxA,gripGroundA);
    grip=localInk(tableA,p-penGesture*flex,gripBoxA,gripInkA);
    a=mix(a,lay(lay(a,ground),grip),smoothstep(0.,.65,length(penGesture)*flex));
  }

  // The ink changes locally as the drawing passes. Each side of the changeover is
  // a fully painted pose; both textures follow the same head and shoulder landmarks.
  vec2 swatch=1.-abs(mod(p/122.,2.)-1.);
  float grain=texture2D(mapA,inkRegister(swatch,256.)).b-.50;
  vec3 stock=vec3(.943,.858,.718)+grain*vec3(.128,.133,.141);
  vec2 scale=tall?vec2(330.,470.):vec2(630.,330.);
  float fromPencil=clamp(length((after-receiving)/scale),0.,1.);
  float beat=.46+.22*fromPencil;
  float change=smoothstep(beat-.006,beat+.006,join+grain*.004);
  vec2 deskAt=(cropA.xy+(registeredB-cropB.xy)/cropB.zw*cropA.zw)*proofSize;
  float sourceEdge=pageMargin(before,pageA[0],pageA[1],pageA[2],pageA[3]);
  float deskEdge=pageMargin(deskAt,pageB[0],pageB[1],pageB[2],pageB[3]);
  float lift=smoothstep(.15,.31,join)*(1.-smoothstep(.80,.94,join));
  float handA=grip.a;
  float handB=localInk(handsA,after,gripBoxB,gripInkB).a;
  vec3 room=join<.5?a:b;
  float inFront=join<.5?handA:handB;
  if(separated>.5) {
    vec3 background=studio(ua,ub);
    float pose=poseProgress;
    vec2 nearToe=footOnFloor(tall?vec2(347.,674.):vec2(692.,369.),tall?vec2(326.,350.):vec2(639.,355.),pose);
    vec2 farToe=footOnFloor(tall?vec2(283.,664.):vec2(628.,366.),tall?vec2(314.,326.):vec2(632.,331.),pose);
    float contact=max(contactShadow(p,nearToe,48.),contactShadow(p,farToe,37.));
    background*=1.-contact*vec3(.16,.18,.20);
    vec3 paperA=mix(a,stock,smoothstep(1.,3.,sourceEdge)*lift*(1.-handA));
    vec3 paperB=mix(b,stock,smoothstep(1.,3.,deskEdge)*lift*(1.-handB));
    vec2 maskA=workingPair(mapA,registeredA,256.),maskB=workingPair(mapB,registeredB,64.);
    // His writing arm follows the plan. The seated colleague is already in
    // the receiving room: reveal her there with its light, at the final scale.
    float split=tall?291.:595.;
    float deskSide=1.-smoothstep(split-5.,split+5.,after.x);
    vec2 deskPixel=ub*proofSize;
    float atDesk=(1.-smoothstep(split-5.,split+5.,deskPixel.x))*workingPair(mapB,ub,64.).r;
    float arrival=.48+.13*clamp((deskPixel.y-(tall?150.:140.))/220.,0.,1.)+.04*(1.-ub.x);
    background=mix(background,texture2D(printB,ub).rgb,atDesk*smoothstep(arrival-.018,arrival+.018,join));
    maskB=mix(maskB,vec2(0.),deskSide);
    // The drafter's head and torso keep their continuous outline. The much thinner chair rails,
    // shoes and trestles change locally along the same advancing edge as their ink.
    float table=tall?246.:240.;
    float cut=mix(pose,change,smoothstep(table-10.,table+8.,after.y));
    float contour=(mix(maskA.g,maskB.g,cut)*255.-128.)*.25;
    float coverage=smoothstep(-.55*pixelProof,.55*pixelProof,contour);
    // Each covered pixel takes its colour from one of the prints that actually
    // contains the figure here. Only the antialiased outer edge admits the room.
    float pigment=min(max(change,1.-maskA.r),maskB.r);
    room=mix(background,mix(paperA,paperB,pigment),coverage);
    inFront=coverage*mix(handA,handB,pigment);
    // The full painting hands off while the cut and its original are registered, at rest.
    float settle=clamp((1.-ub.y)*.55+.25*ub.x,0.,1.);
    room=mix(a,room,smoothstep(.045,.30,join));
    room=mix(room,b,smoothstep(.79+.038*settle,.85+.037*settle,join));
  }
  // Only the four registered page corners carry stock. Keep the two working
  // hands ahead of the page, including at the receiving pencil.
  float liveEdge=pageMargin(p,flight[0],flight[1],flight[2],flight[3]);
  if(liveEdge<0.)return room;
  vec2 uv=sheetUV(p);
  if(!inside(uv))return room;
  float onStock=smoothstep(0.,max(.32,pixelProof),liveEdge);
  float shape=smoothstep(.39,.78,join);
  vec2 seat=texture2D(mapA,inkRegister(uv,256.)).rg,plan=texture2D(mapB,inkRegister(uv,64.)).rg;
  float companions=mix(mix(seat.g,seat.r,smoothstep(.38,.56,join)),plan.r,shape);
  float line=graphiteDensity(p,mix(.92,.66,shape),grain);
  vec3 ink=vec3(.204,.171,.128)+grain*.10;
  vec3 page=mix(stock,ink,companions*.87);
  vec3 result=mix(room,page,lift*onStock);
  float contact=(1.-smoothstep(.25,.33,join))+smoothstep(.80,.89,join);
  float pressure=mix(.89,.76,shape)*lift+.54*contact*(1.-lift)*(1.-smoothstep(.865,.965,join));
  result=mix(result,ink,line*pressure*onStock);
  return mix(result,room,inFront);
}
`;

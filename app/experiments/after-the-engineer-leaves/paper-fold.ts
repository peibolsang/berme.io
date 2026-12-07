// Both leaves are cut from the printed pattern at native resolution. Their common
// edge travels from the threshold to the crease, then into the sheet the pair holds.
export const paperFold = `
struct Leaf { vec2 tl; vec2 tr; vec2 br; vec2 bl; };
float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
vec2 solve2(vec2 p,vec2 u,vec2 v){
  float det=cross2(u,v);
  if(abs(det)<.0000003)return vec2(-20.);
  return vec2(cross2(p,v),cross2(u,p))/det;
}
vec4 leafInk(sampler2D paper,Leaf leaf,vec4 rect,vec2 uv) {
  vec2 u=leaf.tr-leaf.tl,v=leaf.bl-leaf.tl,d=leaf.tl-leaf.tr+leaf.br-leaf.bl;
  vec2 p=uv-leaf.tl,q=solve2(p,u,v);
  for(int j=0;j<3;j++) q+=solve2(p-u*q.x-v*q.y-d*q.x*q.y,u+d*q.y,v+d*q.x);
  if(!inside(q))return vec4(0.);
  return texture2D(paper,mix(rect.xy,rect.zw,q));
}
float side(vec2 a,vec2 b,vec2 p){return cross2(b-a,p-a)/max(.001,length(b-a));}
float paperShadow(Leaf leaf,vec2 p){
  float d=min(min(side(leaf.tl,leaf.tr,p),side(leaf.tr,leaf.br,p)),
              min(side(leaf.br,leaf.bl,p),side(leaf.bl,leaf.tl,p)));
  return smoothstep(-.012,.013,d);
}
vec4 paperBounds(){
  return (proofSize.y>proofSize.x?vec4(10.,73.,439.,744.):vec4(77.,49.,718.,420.))/proofSize.xyxy;
}
float foldLine(){return (proofSize.y>proofSize.x?225.:405.)/proofSize.x;}
vec2 onProof(vec2 p,vec4 crop){return (p-crop.xy)/crop.zw;}

// Keep each working group inside one uninterrupted pool of window light. The
// broad perimeter belongs to the room, so it leaves no human-shaped afterimage.
float company(vec2 uv,float scene){
  bool tall=proofSize.y>proofSize.x;
  vec4 room;
  if(scene==2.) room=tall?vec4(23.,94.,450.,409.):vec4(31.,98.,585.,400.);
  else if(scene==3.) room=tall?vec4(39.,415.,327.,680.):vec4(38.,113.,322.,350.);
  else if(scene==4.) room=tall?vec4(38.,419.,433.,675.):vec4(39.,101.,408.,362.);
  else if(scene==5.) room=tall?vec4(44.,143.,427.,294.):vec4(184.,115.,765.,296.);
  else room=tall?vec4(97.,427.,391.,674.):vec4(439.,120.,744.,383.);
  vec2 p=uv*proofSize;
  vec2 outside=max(max(room.xy-p,p-room.zw),vec2(0.));
  return 1.-smoothstep(4.,tall?106.:113.,length(outside));
}
vec3 openPattern(vec3 cover,vec3 pattern,vec2 ub){
  bool tall=proofSize.y>proofSize.x;
  vec4 rect=paperBounds(),frame=(rect-cropB.xyxy)/cropB.zwzw;
  float seam=foldLine(),sx=(seam-cropB.x)/cropB.z;
  vec2 head=onProof((tall?vec2(293.,503.):vec2(620.,124.))/proofSize,cropA);
  vec2 foot=onProof((tall?vec2(293.,678.):vec2(620.,330.))/proofSize,cropA);
  float sweep=smoothstep(.02,.85,join);
  head=mix(head,vec2(sx,frame.y),sweep);
  foot=mix(foot,vec2(sx,frame.w),sweep);
  float left=smoothstep(.0,.79,join),right=smoothstep(.14,.91,join);
  vec2 l=vec2((frame.x-sx)*left,-.036*sin(3.14159*left));
  vec2 r=vec2((frame.z-sx)*right,-.029*sin(3.14159*right));
  Leaf first=Leaf(head+l,head,foot,foot+l);
  Leaf second=Leaf(head,head+r,foot+r,foot);
  vec4 sheetL=leafInk(inkB,first,vec4(rect.xy,seam,rect.w),screen);
  vec4 sheetR=leafInk(inkB,second,vec4(seam,rect.y,rect.zw),screen);
  sheetL.rgb*=.78+.22*left;
  sheetR.rgb*=.72+.28*right;
  // The desk arrives underneath the open sheet, spreading outwards from its crease.
  float distanceToHinge=length((screen-vec2(sx,clamp(screen.y,frame.y,frame.w)))*aspect);
  float cut=.34+.34*min(1.45,distanceToHinge);
  vec2 door=(tall?vec2(350.,591.):vec2(691.,232.))/proofSize;
  vec2 sourcePoint=cropA.xy+screen*cropA.zw;
  float atDoor=1.-smoothstep(76.,153.,length((sourcePoint-door)*proofSize*vec2(1.,.61)));
  cut=mix(cut,.81,atDoor);
  float softness=mix(.092,.018,atDoor);
  vec3 desk=mix(cover,texture2D(handsA,ub).rgb,smoothstep(cut-softness,cut+softness,join));
  float shade=sin(3.14159*right)*paperShadow(second,screen-vec2(.008,.015));
  vec3 room=lay(lay(desk*(1.-.15*shade),sheetL),sheetR);
  float fingers=texture2D(mapB,ub).r*smoothstep(.62,.95,join);
  return mix(mix(room,pattern,fingers),pattern,smoothstep(.92,1.,join));
}

vec3 foldPattern(vec3 original,vec3 received,vec2 ua,vec2 ub){
  vec4 rect=paperBounds(),frame=(rect-cropA.xyxy)/cropA.zwzw;
  float seam=foldLine(),sx=(seam-cropA.x)/cropA.z;
  float travel=smoothstep(.14,.87,join);
  Leaf leaf=Leaf(mix(frame.xy,onProof(pageB[0],cropB),travel),
    mix(vec2(sx,frame.y),onProof(pageB[1],cropB),travel),
    mix(vec2(sx,frame.w),onProof(pageB[2],cropB),travel),
    mix(frame.xw,onProof(pageB[3],cropB),travel));
  float angle=3.14159265*smoothstep(.012,.74,join),curl=sin(angle);
  float span=(rect.z-seam)/(seam-rect.x);
  vec2 rise=vec2(0.,-.042*curl*(1.-travel));
  Leaf turning=Leaf(leaf.tr,leaf.tr+(leaf.tr-leaf.tl)*cos(angle)*mix(span,1.,travel)+rise,
    leaf.br+(leaf.br-leaf.bl)*cos(angle)*mix(span,1.,travel)+rise*.76,leaf.br);
  vec4 first=leafInk(inkA,leaf,vec4(rect.xy,seam,rect.w),screen);
  vec4 second=leafInk(inkA,turning,vec4(seam,rect.y,rect.zw),screen);
  // As the face turns away, the reverse is unmarked stock from the other half of the same sheet.
  vec4 back=leafInk(inkA,turning,vec4(seam,rect.y,rect.x,rect.w),screen);
  second=mix(second,back,smoothstep(-.12,.12,-cos(angle)));
  second.rgb*=1.-.17*curl;
  vec4 stock=second+first*(1.-second.a);
  vec3 to=lay(received,localInk(handsA,ub*proofSize,paperBoxB,paperGroundB));
  vec3 desk=texture2D(tableA,ua).rgb;
  float cut=.18+.49*(1.-clamp((screen.x+.23*screen.y)/1.23,0.,1.));
  float receivingPair=company(ub,2.);
  cut=mix(cut,.46,receivingPair);
  float penumbra=mix(.09,.016,receivingPair);
  vec3 room=mix(desk,to,smoothstep(cut-penumbra,cut+penumbra,join));
  float lifted=sin(3.14159265*travel);
  float shade=paperShadow(leaf,screen-vec2(.009,.019)*lifted);
  vec3 result=lay(room*(1.-.17*lifted*shade),stock);
  float fingers=localInk(handsA,ub*proofSize,paperBoxB,paperHoldB).a;
  result=mix(result,received,fingers*smoothstep(.61,.91,join));
  result=mix(result,original,texture2D(mapA,ua).r*(1.-smoothstep(.01,.37,join)));
  result=mix(original,result,smoothstep(0.,.065,join));
  return mix(result,received,smoothstep(.83,.985,join));
}
`;

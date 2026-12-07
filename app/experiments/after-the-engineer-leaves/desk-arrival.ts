// The same native print coordinates are used to cut the actors and project them.
export const deskStage = [
  {
    box: [0, 94, 452, 315],
    eyeA: [213, 189],
    eyeB: [118, 162],
    man: [205, 337.6],
    right: 409,
    stacksA: [87, 264, 280, 435],
    stacksB: [87, 218, 308, 435],
  },
  {
    box: [0, 411, 450, 313],
    eyeA: [216, 491],
    eyeB: [116, 480],
    man: [232, 644.4],
    right: 447,
    stacksA: [93, 271, 280, 442],
    stacksB: [92, 239, 296, 442],
  },
] as const;

export const deskArrival = `
vec4 stageBounds() {
  return proofSize.y>proofSize.x?vec4(${deskStage[1].box.join(",")}):vec4(${deskStage[0].box.join(",")});
}
vec4 stageMasks(sampler2D atlas,vec2 p,vec4 box) {
  vec2 q=(p-box.xy)/box.zw;
  if(!inside(q))return vec4(0.);
  vec4 masks=texture2D(atlas,vec2(q.x,(1.+q.y)/3.));
  masks.a=clamp((masks.a*255.-128.)/127.,0.,1.);
  return masks;
}
vec3 deskGround(vec3 room,sampler2D atlas,vec2 p,vec4 box) {
  vec2 q=(p-box.xy)/box.zw;
  if(!inside(q))return room;
  return texture2D(atlas,vec2(q.x,q.y/3.)).rgb;
}
// Match the edges of the two paper piles on the desktop as the top sheet
// travels. This mapping never reaches the people or the window.
float stackX(float x,vec4 footprint,vec4 nativeEdges) {
  vec3 q=clamp((x-footprint.xyz)/(footprint.yzw-footprint.xyz),0.,1.);
  return x+dot(q,(nativeEdges.yzw-nativeEdges.xyz)-(footprint.yzw-footprint.xyz))
    +(nativeEdges.x-footprint.x)*smoothstep(footprint.x-12.,footprint.x,x);
}
vec3 sharedTable(vec3 a,vec3 b,vec2 p,vec4 box) {
  bool tall=proofSize.y>proofSize.x;
  vec4 aEdges=tall?vec4(${deskStage[1].stacksA.join(",")}):vec4(${deskStage[0].stacksA.join(",")});
  vec4 bEdges=tall?vec4(${deskStage[1].stacksB.join(",")}):vec4(${deskStage[0].stacksB.join(",")});
  vec4 moving=mix(aEdges,bEdges,smoothstep(.15,.83,join));
  float onDesk=smoothstep(tall?647.:340.,tall?655.:348.,p.y);
  vec2 pa=vec2(mix(p.x,stackX(p.x,moving,aEdges),onDesk),p.y);
  vec2 pb=vec2(mix(p.x,stackX(p.x,moving,bEdges),onDesk),p.y);
  float change=mix(smoothstep(.70,.80,join),smoothstep(.41,.57,join),onDesk);
  return mix(deskGround(a,mapA,pa,box),deskGround(b,mapB,pb,box),change);
}
mat2 studioTurn(float angle) {return mat2(cos(angle),sin(angle),-sin(angle),cos(angle));}
vec4 castInk(sampler2D print,sampler2D atlas,vec2 p,vec4 box,bool colleague) {
  vec4 coverage=stageMasks(atlas,p,box);
  float alpha=colleague?coverage.g:coverage.r;
  if(alpha<=0.)return vec4(0.);
  vec3 rgb=texture2D(print,p/proofSize).rgb;
  if(colleague || p.x<50.) {
    vec2 q=(p-box.xy)/box.zw;
    vec4 hidden=texture2D(atlas,vec2(q.x,(2.+q.y)/3.));
    rgb=mix(rgb,hidden.rgb,hidden.a);
  }
  return vec4(rgb*alpha,alpha);
}
vec4 arrivingPeople(vec2 p,vec4 box) {
  bool tall=proofSize.y>proofSize.x;
  vec2 eyeA=tall?vec2(${deskStage[1].eyeA.join(",")}):vec2(${deskStage[0].eyeA.join(",")});
  vec2 eyeB=tall?vec2(${deskStage[1].eyeB.join(",")}):vec2(${deskStage[0].eyeB.join(",")});
  vec2 seat=tall?vec2(${deskStage[1].man.join(",")}):vec2(${deskStage[0].man.join(",")});
  float edge=tall?${deskStage[1].right.toFixed(1)}:${deskStage[0].right.toFixed(1)};
  float enter=smoothstep(.015,.91,join);
  float moveChair=smoothstep(.075,.84,join);
  // He crosses in front of the desk. His shoulder leads, the nib settles
  // last. Rotation and translation retain the native silhouette at every frame.
  float lean=.060*(1.-smoothstep(.42,.93,join));
  vec2 visitor=vec2((cropB.x*proofSize.x-edge-14.)*(1.-enter),0.);
  vec2 manAt=seat+studioTurn(-lean)*(p-seat-visitor);
  vec4 man=castInk(printB,mapB,manAt,box,true);

  // Her chair makes room for him. The two poses follow the same horizontal
  // track; the head and the pointing arm change drawing behind his silhouette.
  float stepX=eyeB.x-eyeA.x;
  vec2 restAt=p-vec2(stepX*moveChair,0.);
  vec2 pointAt=p+vec2(stepX*(1.-moveChair),0.);
  vec4 rest=castInk(printA,mapA,restAt,box,false);
  vec4 point=castInk(printB,mapB,pointAt,box,false);
  float torso=smoothstep(tall?483.:161.,tall?521.:205.,manAt.y);
  float toGrip=smoothstep(tall?612.:307.,tall?659.:350.,manAt.y);
  float centre=mix(tall?306.:308.,tall?297.:286.,torso);
  centre=mix(centre,tall?251.:257.,toGrip);
  float passed=1.-smoothstep(centre-5.,centre+5.,manAt.x);
  vec4 woman=mix(rest,point,passed);
  float table=(tall?644.4:337.6)+11.*(1.-smoothstep(77.,85.,p.x));
  // His free hand is in his lap. The fixed rear edge of the tabletop hides
  // the lower sleeve; the hand holding the pencil stays on this side of it.
  float farArm=1.-smoothstep(246.,269.,manAt.x);
  man*=1.-farArm*smoothstep(table-.55,table+.55,p.y);
  vec4 front=man+woman*(1.-man.a);
  float settled=smoothstep(.76,.92,join);
  return mix(front,woman+man*(1.-woman.a),settled*farArm*smoothstep(table-18.,table-11.,p.y));
}
`;

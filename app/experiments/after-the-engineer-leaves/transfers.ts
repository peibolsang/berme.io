export const transfers = `
vec2 pointOnSheet(vec2 tl,vec2 tr,vec2 br,vec2 bl,vec2 q) {
  return mix(mix(tl,tr,q.x),mix(bl,br,q.x),q.y);
}
vec2 sheetUV(vec2 pos){
  vec2 u=flight[1]-flight[0],v=flight[3]-flight[0],d=flight[0]-flight[1]+flight[2]-flight[3];
  vec2 p=pos-flight[0],q=solve2(p,u,v);
  for(int n=0;n<3;n++) q+=solve2(p-u*q.x-v*q.y-d*q.x*q.y,u+d*q.y,v+d*q.x);
  return q;
}
vec4 travellingInk(vec2 q){
  vec2 pa=pointOnSheet(pageA[0],pageA[1],pageA[2],pageA[3],q);
  vec2 pb=pointOnSheet(pageB[0],pageB[1],pageB[2],pageB[3],q);
  vec4 front=localInk(tableA,pa*proofSize,paperBoxA,paperInkA);
  vec4 reverse=localInk(handsA,pb*proofSize,paperBoxB,paperInkB);
  vec4 sheet=sceneA==5.?front:mix(front,reverse,smoothstep(.35,.52,join));
  if(sceneA==3.) {
    // All hands have their own cels here. Use clean stock across the moving
    // sheet so neither an old fingertip nor a second pencil travels with it.
    bool tall=proofSize.y>proofSize.x;
    vec2 sampleAt=(tall?vec2(221.,681.):vec2(228.,371.))+mod(pb*proofSize,vec2(9.,3.));
    vec3 stock=texture2D(printB,sampleAt/proofSize).rgb;
    float mark=smoothstep(.86,.99,join);
    vec2 ring=(pb*proofSize-(tall?vec2(237.,670.9):vec2(241.1,360.7)))/(tall?vec2(7.05,2.98):vec2(7.45,3.36));
    float oval=1.-smoothstep(.75,1.4,length(ring));
    sheet.rgb=mix(stock*sheet.a,reverse.rgb,mark*oval);
  }
  // The turning face catches a little raking light along its fold, then settles flat.
  sheet.rgb*=1.-.15*sin(3.14159*smoothstep(.05,.87,join))*(.36+.64*clamp(q.y,0.,1.));
  return sheet;
}
vec3 carrySheet(vec3 a,vec3 b,vec2 ua,vec2 ub){
  vec4 sourceGround=localInk(tableA,ua*proofSize,paperBoxA,paperGroundA);
  vec3 from=lay(a,sourceGround);
  vec3 to=sceneA==5.?b:lay(b,localInk(handsA,ub*proofSize,paperBoxB,paperGroundB));
  float gripB=sceneA==5.?0.:localInk(handsA,ub*proofSize,paperBoxB,paperHoldB).a;
  // The moving sheet draws the next work surface into view.
  vec2 start=onProof((pageA[0]+pageA[2])*.5,cropA);
  vec2 finish=onProof((pageB[0]+pageB[2])*.5,cropB);
  vec2 delta=(finish-start)*aspect;
  vec2 axis=delta/max(.0001,length(delta));
  float reach=dot((screen-start)*aspect,axis);
  float cut=.46+.35*reach+.12*(screen.y-start.y);
  float roomCut=clamp(cut,.18,.79);
  float soft=.082;
  // Make the match cut on the working pair as a unit. A hand and its owner
  // have the same exposure time even when opposite ends of the room are changing.
  float workingPairMask=max(company(ua,sceneA),company(ub,sceneB));
  roomCut=mix(roomCut,.53,workingPairMask);
  soft=mix(soft,.013,workingPairMask);
  float development=smoothstep(roomCut-soft,roomCut+soft,join);
  vec4 stage=stageBounds();
  vec3 result=sceneA==3.?sharedTable(a,b,ub*proofSize,stage):mix(from,to,development);
  vec2 lo=min(min(flight[0],flight[1]),min(flight[2],flight[3]));
  vec2 hi=max(max(flight[0],flight[1]),max(flight[2],flight[3]));
  vec2 pad=(hi-lo)*.36+vec2(.025);
  if(all(greaterThan(screen,lo-pad)) && all(lessThan(screen,hi+pad))) {
    vec2 q=sheetUV(screen);
    if(all(greaterThan(q,vec2(-.65))) && all(lessThan(q,vec2(1.65)))) {
      float raised=sin(3.14159*smoothstep(.02,.96,join));
      vec2 penumbra=sheetUV(screen-vec2(.004,.011)*raised);
      float shade=travellingInk(penumbra).a;
      // The file already inside the bag occludes the note along its sloping lip.
      float pocket=1.;
      if(sceneA==5.) {
        vec2 lipA=onProof(pageB[0],cropB),lipB=onProof(pageB[1],cropB);
        float along=(screen.x-lipA.x)/(lipB.x-lipA.x);
        float below=screen.y-mix(lipA.y,lipB.y,along)+.002;
        pocket=1.-smoothstep(.57,.72,join)*smoothstep(-.001,.001,below);
      }
      result*=1.-shade*raised*.19*pocket;
      vec4 stock=travellingInk(q)*pocket;
      result=lay(result,stock);
      if(sceneA!=3.) {
        float holdA=localInk(tableA,ua*proofSize,paperBoxA,paperHoldA).a;
        result=mix(result,a,stock.a*holdA*(1.-smoothstep(.035,.28,join)));
        result=mix(result,b,stock.a*gripB*smoothstep(.68,.92,join));
      }
    }
  }
  if(sceneA==3.) {
    vec2 p=ub*proofSize;
    result=lay(result,arrivingPeople(p,stage));
    float cup=stageMasks(mapA,p,stage).a;
    result=mix(result,mix(a,b,development),cup);
  }
  result=mix(a,result,smoothstep(.0,.075,join));
  return mix(result,b,smoothstep(.90,1.,join));
}

`;

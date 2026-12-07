import { landscapeArch, portraitArch, type ArchProof } from "./arch-proofs";

function constants(proof: ArchProof) {
  const edges = [proof.outside[0][0], proof.inside[0][0], proof.inside.at(-1)![0], proof.outside.at(-1)![0]];
  return {
    sill: proof.sill.map((n) => n.toFixed(2)).join(","),
    posts: proof.posts.map((n) => n.toFixed(2)).join(","),
    edges: edges.map((n) => n.toFixed(2)).join(","),
  };
}
const wide = constants(landscapeArch),
  tall = constants(portraitArch);

// The strip is a ruled surface between two measured curves. Its original flat upper and lower
// edges are also the edges that arrive on the stone. The rooms behind it are sampled at fixed UVs.
export const windowArch = `
float archHeight(float u,float row) {
  vec2 bytes=texture2D(inkB,vec2((.5+1535.*clamp(u,0.,1.))/1536.,row)).rg;
  return dot(bytes,vec2(65280.,255.))*(512./65535.)-128.;
}
float printForeground(vec4 separation) {
  return clamp((1.-separation.a)*(255./126.),0.,1.);
}
vec3 exposedGround(vec3 image,vec4 separation,float amount) {
  return image+(separation.rgb-vec3(128./255.))*(amount/.49);
}
float inset(float x,float lo,float hi,float aa) {
  return smoothstep(lo-aa,lo+aa,x)*(1.-smoothstep(hi-aa,hi+aa,x));
}
vec3 bendWindow(vec3 a,vec3 b,vec2 uvA,vec2 uvB) {
  bool tall=proofSize.y>proofSize.x;
  vec4 sill=tall?vec4(${tall.sill}):vec4(${wide.sill});
  vec4 bars=tall?vec4(${tall.posts}):vec4(${wide.posts});
  vec4 jamb=tall?vec4(${tall.edges}):vec4(${wide.edges});
  float base=tall?${portraitArch.foot.toFixed(1)}:${landscapeArch.foot.toFixed(1)};
  vec2 p=uvA*proofSize;
  // Express the second print in the coordinate system of the first, including its responsive crop.
  vec2 scale=cropA.zw/cropB.zw;
  vec2 offset=proofSize*(cropA.xy-cropB.xy*scale);
  float bow=smoothstep(.017,.84,join),travel=smoothstep(.17,.85,join);
  vec2 ends=mix(sill.xz,jamb.xw*scale.x+offset.x,travel);
  float span=ends.y-ends.x,u=clamp((p.x-ends.x)/span,0.,1.);
  float sourceX=mix(sill.x,sill.z,u),stoneX=mix(jamb.x,jamb.w,u);
  float masonryTop=archHeight(u,.25),masonryInside=archHeight(u,.75);
  float top=mix(sill.y,masonryTop*scale.y+offset.y,bow);
  float underside=mix(sill.w,masonryInside*scale.y+offset.y,bow);
  float landing=base*scale.y+offset.y;
  // Carry the foot down to the desk until the shop counter can take its weight.
  float floorLine=mix(sill.w,(tall?647.:339.),smoothstep(.15,.55,join));
  float foot=mix(max(floorLine,landing),landing,smoothstep(.70,.92,join));
  vec2 interior=ends.x+span*(jamb.yz-jamb.xx)/(jamb.w-jamb.x);
  float aa=.43;
  float outer=inset(p.x,ends.x,ends.y,aa)*inset(p.y,top,foot,aa);
  float inner=inset(p.x,interior.x,interior.y,aa);
  float aperture=inner*inset(p.y,underside,max(foot,floorLine),aa);
  float face=outer*(1.-inner*smoothstep(underside-aa,underside+aa,p.y));

  vec4 oldPlate=texture2D(mapA,uvA),newPlate=texture2D(mapB,uvB);
  float release=smoothstep(.001,.047,join);
  vec3 desk=exposedGround(a,oldPlate,release);
  vec3 shop=exposedGround(b,newPlate,1.);

  // The workshop can first be seen through the opening made by the rising rail. Once the
  // spring points are set, its plaster and counters develop outwards from that opening.
  vec2 outside=max(vec2(max(ends.x-p.x,p.x-ends.y),max(top-p.y,p.y-foot)),vec2(0.));
  float distanceToBay=length(outside)+.125*abs(p.y-.72*foot)*smoothstep(0.,35.,outside.x);
  float radius=smoothstep(.53,.97,join)*length(proofSize*cropA.zw);
  float rim=6.+10.*smoothstep(.54,.91,join);
  float exterior=(1.-smoothstep(radius-rim,radius+rim,distanceToBay))*smoothstep(.52,.63,join);
  float room=max(aperture*release,exterior);
  float clerk=printForeground(oldPlate),makers=printForeground(newPlate);
  // The turning edge of the tailor's cloth carries the last reveal across the old desk.
  // Give each small patch its own arrival so the whole clerk never becomes translucent.
  vec2 fold=tall?vec2(222.,319.):vec2(442.,311.);
  float fromFold=length((uvB*proofSize-fold)*vec2(.70,1.));
  float reachesDesk=.635+.175*clamp(fromFold/(tall?506.:427.),0.,1.);
  float clearDesk=smoothstep(reachesDesk-.009,reachesDesk+.009,join);
  room=max(room,clerk*clearDesk);
  vec3 result=mix(desk,shop,room);

  // The posts travel with the two ends of the sill. Their upper ends feed into
  // the shoulders while the lower ends occupy the same space as the new piers.
  bool left=p.x<(ends.x+ends.y)*.5;
  float woodLeft=left?bars.x:bars.z,woodRight=left?bars.y:bars.w;
  float pierWidth=left?(jamb.y-jamb.x)*scale.x:(jamb.w-jamb.z)*scale.x;
  float postWidth=mix(woodRight-woodLeft,pierWidth,bow);
  float heel=left?ends.x+postWidth*.5:ends.y-postWidth*.5;
  float station=left?(jamb.y-jamb.x)*.46/(jamb.w-jamb.x):1.-(jamb.w-jamb.z)*.46/(jamb.w-jamb.x);
  float shoulder=mix(sill.y,archHeight(station,.25)*scale.y+offset.y,bow);
  float tuck=smoothstep(.015,.48,join);
  float cap=mix(-16.,shoulder+4.,tuck);
  float rise=clamp((foot-p.y)/max(1.,foot-cap),0.,1.);
  float tilt=(left?1.:-1.)*7.*sin(3.14159*tuck)*rise;
  float postU=(p.x-heel-tilt)/postWidth+.5;
  float post=inset(p.x,heel+tilt-postWidth*.5,heel+tilt+postWidth*.5,aa)
    *inset(p.y,cap+(postU-.5)*1.6*sin(3.14159*tuck),foot,aa);
  if(post>.001 && join<.50) {
    vec2 sampleAt=vec2(mix(woodLeft+.55,woodRight-.55,clamp(postU,0.,1.)),max(1.,sill.w-(foot-p.y)));
    vec3 timberInk=texture2D(printA,sampleAt/proofSize).rgb;
    float cover=printForeground(texture2D(mapA,sampleAt/proofSize));
    timberInk=mix(timberInk,texture2D(printA,vec2(sampleAt.x,74.+mod(p.y,23.))/proofSize).rgb,cover);
    result=mix(result,timberInk,post*release*(1.-smoothstep(.41,.50,join)));
  }

  if(face>.001) {
    float onPier=step(stoneX,jamb.y)+step(jamb.z,stoneX);
    float bottom=mix(underside,foot,min(1.,onPier));
    float v=clamp((p.y-top)/max(.4,bottom-top),0.,1.);
    // The thin wooden edge has its original grain at every thickness. The stone is sampled
    // from the actual arch, including its shadowed underside, as the shoulders broaden.
    float grainDepth=sill.w-sill.y-2.;
    float grainY=1.+grainDepth-abs(mod(max(0.,p.y-top-1.),2.*grainDepth)-grainDepth);
    vec2 woodAt=vec2(sourceX,sill.y+grainY);
    vec3 wood=texture2D(printA,woodAt/proofSize).rgb;
    float covered=printForeground(texture2D(mapA,woodAt/proofSize));
    float timber=tall?298.:522.;
    vec2 reserve=vec2(timber+mod(sourceX,29.),woodAt.y)/proofSize;
    wood=mix(wood,texture2D(printA,reserve).rgb,covered);
    float sy=mix(masonryTop,mix(masonryInside,base,min(1.,onPier)),v);
    vec2 stoneAt=vec2(stoneX,sy);
    vec3 stone=texture2D(printB,clamp(stoneAt/proofSize,vec2(0.),vec2(1.))).rgb;
    float visible=inset(sy,0.,base,1.)*inset(stoneX,0.,proofSize.x,1.);
    visible*=smoothstep(-.044,.004,stone.g-stone.r)*(1.-smoothstep(.52,.65,stone.r));
    // Continue the same green ink through the hidden portion of the vault.
    vec2 witness=tall?vec2(230.5,124.):vec2(435.,106.);
    vec2 fibre=vec2(abs(mod(sourceX*.94,10.)-5.),abs(mod(p.y-top,26.)-13.));
    vec3 green=texture2D(printB,(witness+fibre)/proofSize).rgb;
    stone=mix(green*(1.-.085*v),stone,visible);
    float pigment=smoothstep(.15,.78,join-.065*(u-.5));
    result=mix(result,mix(wood,stone,pigment),face*release);
  }
  // The clerk stays in front of her window, and the tailor's cuff passes in front of the new pier.
  result=mix(result,b,makers*room*smoothstep(.52,.85,join));
  result=mix(result,a,clerk*(1.-clearDesk));
  // Once both contours are registered, hand the little irregularities of the edge back to the original ink.
  return mix(result,b,smoothstep(.885,.985,join));
}
`;

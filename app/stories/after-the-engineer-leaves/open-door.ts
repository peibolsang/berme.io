// The door turns about the hinge at the left of the print. The native
// scanline profile includes its beveled edge, diagonal foot and brass knob.
export const openDoor = `
float doorEdge(sampler2D profile,float y) {
  vec2 digits=texture2D(profile,vec2(.5,clamp(y/proofSize.y,0.,1.))).rg;
  return dot(digits,vec2(65280.,255.))*proofSize.x/65535.;
}
vec3 swingDoor(vec3 room,sampler2D print,sampler2D coat,sampler2D profile,vec2 uv,
               vec4 box,float gutter,float action,float strength) {
  bool tall=proofSize.y>proofSize.x;
  vec2 p=uv*proofSize;
  float jamb=tall?114.:369.5;
  if(p.x>jamb+46.)return room;
  float swing=gesture(clock,6.2)*strength;
  if(swing<=.0001)return room;
  // Inverse perspective projection. The hinge stays fixed; motion increases
  // toward the latch. Only the leaf changes perspective.
  float depth=.025*swing, horizon=tall?265.:179.;
  float span=1.+(tall?19.:24.)*swing/jamb;
  float x=p.x/(span+depth*p.x/jamb);
  vec2 source=vec2(x,horizon+(p.y-horizon)*(1.-depth*x/jamb));
  float newEdge=doorEdge(profile,source.y);
  float coverage=1.-smoothstep(newEdge-.38,newEdge+.38,source.x);
  float oldEdge=doorEdge(profile,p.y);
  if(coverage<=0. && p.x>=oldEdge+.5)return room;
  // The coat crosses in front of this plane. Reuse its empty-door repair
  // behind it, and keep the departing fabric in the foreground.
  vec2 coord=(source-box.xy)/box.zw, old=(p-box.xy)/box.zw;
  vec3 wood=texture2D(print,source/proofSize).rgb;
  if(inside(coord))wood=lay(wood,texture2D(coat,vec2(coord.x,gutter+coord.y*(.5-2.*gutter))));
  float vacated=(1.-coverage)*(1.-smoothstep(oldEdge-.38,oldEdge+.38,p.x))*smoothstep(jamb-1.,jamb+1.,p.x);
  vec3 wall=texture2D(print,vec2((oldEdge+2.5)/proofSize.x,uv.y)).rgb;
  vec3 turned=mix(mix(room,wall,vacated),wood,coverage);
  old.x+=(1.+5./box.z)*action;
  float visitor=inside(old)?texture2D(coat,vec2(old.x,.5+gutter+old.y*(.5-2.*gutter))).a:0.;
  return mix(turned,room,visitor);
}
`;

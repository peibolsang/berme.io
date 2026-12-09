import { graphite } from "./graphite";
import { pencilStations } from "./pencil-stroke";
import { windowArch } from "./window-arch";
import { life } from "./life";
import { breezeInk } from "./breeze";
import { deskArrival } from "./desk-arrival";
import { transfers } from "./transfers";
import { openDoor } from "./open-door";
import { deskInset, sharedDesk } from "./shared-desk";
import { paperFold } from "./paper-fold";

// The final handoff has corresponding landmarks in both editions of the print.
export const vertex = `
precision highp float;
attribute vec2 position, partner;
uniform float poseProgress;
uniform vec2 proofSize;
uniform vec4 cropA, cropB;
varying vec2 screen, registeredA, registeredB;
void main() {
  registeredA=position/proofSize;
  registeredB=partner/proofSize;
  if(poseProgress>=0.) {
    screen=mix((registeredA-cropA.xy)/cropA.zw,(registeredB-cropB.xy)/cropB.zw,poseProgress);
    gl_Position=vec4(screen.x*2.-1.,1.-screen.y*2.,0.,1.);
  } else {
    screen=vec2(position.x*.5+.5,.5-position.y*.5);
    gl_Position=vec4(position,0.,1.);
  }
}`;

export const fragment = `
precision highp float;
varying vec2 screen, registeredA, registeredB;
uniform sampler2D printA, printB, inkA, inkB, mapA, mapB, tableA, handsA;
uniform vec4 cropA, cropB, boxA, boxB;
uniform vec2 proofSize, aspect, gutters;
uniform vec4 paperHoldA,paperHoldB;
uniform vec4 paperBoxA,paperBoxB,paperGroundA,paperGroundB,paperInkA,paperInkB;
uniform vec4 gripBoxA,gripBoxB,gripGroundA,gripGroundB,gripInkA,gripInkB;
uniform vec2 pageA[4],pageB[4],flight[4];
uniform vec3 stroke[${pencilStations}];
uniform vec2 penGesture;
uniform float penLength,pixelProof,separated,poseProgress;
uniform vec4 breezeBox;
uniform float breezeStrength;
uniform float sceneA, sceneB, join, clock, actionA, actionB, strengthA, strengthB;

// A distinct outward gesture, a short hold and a longer, eased return.
float gesture(float t,float period) {
  float phase=fract(max(0.,t)/period);
  return smoothstep(0.,.35,phase)*(1.-smoothstep(.43,.92,phase));
}
// A current rises, followed by a softer tug. There is still visible travel
// over a short reading pause, whichever part of the breeze a reader arrives in.
float passingAir(float time,float phase) {
  float beat=1.54*time+phase+.22*sin(.77*time+.6*phase);
  float swell=.5+.5*sin(beat),tail=.5+.5*sin(beat-.80);
  return (.79*swell+.21*tail)*(.90+.10*sin(.51*time+phase));
}
vec3 painted(sampler2D ground, sampler2D detail, vec2 uv, vec4 box,
             float scene, float action, float strength, float gutter) {
  if(uv.x<0. && proofSize.x>proofSize.y && (scene==3. || scene==4.))
    return texture2D(detail,vec2(1.+uv.x/${deskInset.toFixed(9)},uv.y)).rgb;
  vec3 rgb=texture2D(ground,uv).rgb;
  if (box.z>0. && (scene==0. || scene==7.)) {
    vec2 local=(uv*proofSize-box.xy)/box.zw;
    vec3 original=rgb;
    float hemCoverage=0.;
    if(all(greaterThanEqual(local,vec2(0.))) && all(lessThanEqual(local,vec2(1.)))) {
      vec4 restored=texture2D(detail,vec2(local.x,gutter+local.y*(.5-2.*gutter)));
      rgb=restored.rgb+rgb*(1.-restored.a);
      if(scene==0.)hemCoverage=texture2D(detail,vec2(local.x,.5+gutter+local.y*(.5-2.*gutter))).a;
    }
    vec2 offset=vec2(0.);
    if(scene==0.) {
      // The bag, wrist, buttons and planted feet are on the fixed plate.
      float waist=smoothstep(.51,.68,local.y);
      float freeEdge=1.-smoothstep(.16,.82,local.x);
      float air=passingAir(clock-local.y*.52,-.72);
      offset=vec2(-11.5,3.2)*air*waist*freeEdge*strength;
    } else {
      offset.x=-(box.z+5.)*action;
    }
    vec2 at=local-offset/box.zw;
    if(scene==0.) {
      // The rectangular separation contains both the pinned waist and the
      // free hem. Keep the original print at the waist down to its paper grain.
      float movingCoverage=0.;
      if(all(greaterThan(at,vec2(0.))) && all(lessThan(at,vec2(1.))))
        movingCoverage=texture2D(detail,vec2(at.x,.5+gutter+at.y*(.5-2.*gutter))).a;
      vec3 moving=texture2D(ground,(box.xy+at*box.zw)/proofSize).rgb;
      return original+movingCoverage*(moving-original)+max(0.,hemCoverage-movingCoverage)*(rgb-original);
    }
    if(all(greaterThan(at,vec2(0.))) && all(lessThan(at,vec2(1.)))) {
      vec4 pigment=texture2D(detail,vec2(at.x,.5+gutter+at.y*(.5-2.*gutter))); // Uploaded premultiplied; no fringe at a moving silhouette.
      rgb=pigment.rgb+rgb*(1.-pigment.a);
    }
  }
  return rgb;
}

${life}
${openDoor}
${breezeInk}
${paperFold}
${deskArrival}
${transfers}
${windowArch}
${graphite}
vec3 impressionA(vec2 uv) {
  vec3 rgb=painted(printA,inkA,uv,boxA,sceneA,actionA,strengthA,gutters.x);
  return sceneLife(rgb,printA,tableA,uv,sceneA,strengthA,paperBoxA,paperGroundA,paperInkA,paperHoldA,gripBoxA,gripGroundA,gripInkA);
}
vec3 impressionB(vec2 uv) {
  vec3 rgb=painted(printB,inkB,uv,boxB,sceneB,actionB,strengthB,gutters.y);
  return sceneLife(rgb,printB,handsA,uv,sceneB,strengthB,paperBoxB,paperGroundB,paperInkB,paperHoldB,gripBoxB,gripGroundB,gripInkB);
}
${sharedDesk}
void main() {
  vec2 uvA=cropA.xy+screen*cropA.zw, uvB=cropB.xy+screen*cropB.zw;
  if(join<=0.) {
    vec3 room=impressionA(uvA);
    if(sceneA==0.)room=writeAtDoor(room,mapA,uvA,breezeStrength);
    if(sceneA==1.)room=liftSwatch(room,printA,mapA,uvA);
    if(sceneA==7.)room=swingDoor(room,printA,inkA,mapA,uvA,boxA,gutters.x,actionA,breezeStrength);
    if(sceneA==4.)room=restingPencil(printA,mapA,room,uvA,breezeStrength);
    gl_FragColor=vec4(room,1.);return;
  }
  if(join>=1.) {
    vec3 room=impressionB(uvB);
    if(sceneB==0.)room=writeAtDoor(room,mapB,uvB,breezeStrength);
    if(sceneB==1.)room=liftSwatch(room,printB,mapB,uvB);
    if(sceneB==7.)room=swingDoor(room,printB,inkB,mapB,uvB,boxB,gutters.y,actionB,breezeStrength);
    if(sceneB==4.)room=restingPencil(printB,mapB,room,uvB,breezeStrength);
    gl_FragColor=vec4(room,1.);return;
  }

  if(sceneA==6.) {
    vec3 a,b;
    if(separated>.5) {
      a=texture2D(printA,registeredA).rgb;
      b=texture2D(printB,registeredB).rgb;
    } else {
      a=impressionA(registeredA);
      b=impressionB(registeredB);
    }
    gl_FragColor=vec4(redrawRoom(a,b,uvA,uvB),1.);
    return;
  }
  vec3 a=impressionA(uvA);
  vec3 b=impressionB(uvB);
  vec3 result;
  if(sceneA==0.) result=openPattern(a,b,uvB);
  else if(sceneA==1.) result=foldPattern(a,b,uvA,uvB);
  else if(sceneA==4.) result=bendWindow(a,b,uvA,uvB);
  else result=carrySheet(a,b,uvA,uvB);
  gl_FragColor=vec4(result,1.);
}`;

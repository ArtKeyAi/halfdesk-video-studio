// A lit 3D stage in the palette (three.js via @remotion/three) for hero shots. It supplies the light ground
// with soft shadows, the lights, a keyframed camera and HTML labels pinned to world points; the video supplies the
// objects as react-three-fiber children (<mesh castShadow>...</mesh>) whose props are functions of useCurrentFrame().
// Depth comes from light, shadow, scale and parallax, never from glow, bloom or particle swarms. No tone mapping, so
// subject colours render as their hex. In a vertical frame the horizontal view is narrow (about 23...): stage things
// along the depth axis or above one another rather than side by side.
import React, {useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {EASE} from './MotionKit';
import {TYPE} from './editorial';
import {PALETTE} from './theme';

export type V3 = readonly [number, number, number];
/** Camera keys; the move between two keys eases with EASE.camera. */
export type CamKey = {frame: number; pos: V3; look: V3};
/** `show`: the frame the label appears (a 4-frame fade); omitted means it is there from frame 0. */
export type Label3D = {at: V3; text: React.ReactNode; dx?: number; dy?: number; size?: number; show?: number};

const FOV = 40;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Camera position and target at a frame. */
export function cameraAt(keys: readonly CamKey[], frame: number): {pos: THREE.Vector3; look: THREE.Vector3} {
  const i = Math.max(0, keys.findIndex((k, j) => frame < (keys[j + 1]?.frame ?? Infinity)));
  const a = keys[i], b = keys[i + 1] ?? a;
  const k = b === a ? 0 : interpolate(frame, [a.frame, b.frame], [0, 1], {...clamp, easing: EASE.camera});
  const mix = (p: V3, q: V3) => new THREE.Vector3(p[0] + (q[0] - p[0])*k, p[1] + (q[1] - p[1])*k, p[2] + (q[2] - p[2])*k);
  return {pos: mix(a.pos, b.pos), look: mix(a.look, b.look)};
}

/** Screen position (px) of a world point at this frame, for HTML that follows the camera. */
export function project(keys: readonly CamKey[], frame: number, at: V3, width: number, height: number): [number, number] {
  const cam = new THREE.PerspectiveCamera(FOV, width/height, .1, 400);
  const {pos, look} = cameraAt(keys, frame);
  cam.position.copy(pos); cam.lookAt(look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const v = new THREE.Vector3(...at).project(cam);
  return [(v.x + 1)/2*width, (1 - v.y)/2*height];
}

function Rig({keys}: {keys: readonly CamKey[]}) {
  const {camera, scene} = useThree();
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    scene.background = new THREE.Color(PALETTE.ground);
    scene.fog = new THREE.Fog(PALETTE.ground, 40, 90);
    const {pos, look} = cameraAt(keys, frame);
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  });
  return <>
    {/* The ground renders as exactly PALETTE.ground (unlit); the catcher only darkens where shadows fall. */}
    <mesh rotation-x={-Math.PI/2}><planeGeometry args={[400, 400]}/><meshBasicMaterial color={PALETTE.ground}/></mesh>
    <mesh rotation-x={-Math.PI/2} position-y={.002} receiveShadow><planeGeometry args={[400, 400]}/><shadowMaterial color={PALETTE.ink} opacity={.16}/></mesh>
    <hemisphereLight args={['#ffffff', '#b9bec6', 1.6]}/>
    <directionalLight position={[-8, 18, 10]} intensity={1.3} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0005}
      shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-camera-near={1} shadow-camera-far={60}/>
  </>;
}

/** A lit stage with a flying camera. Children are three.js objects; use meshStandardMaterial in subject colours
 *  (roughness about .6, metalness 0) and castShadow so they sit on the ground. */
export function Stage3D({camera, labels = [], children}: {camera: readonly CamKey[]; labels?: readonly Label3D[]; children?: React.ReactNode}) {
  const {width, height} = useVideoConfig();
  const frame = useCurrentFrame();
  return <>
    <ThreeCanvas width={width} height={height} dpr={1.5} shadows flat gl={{antialias: true}}
      camera={{fov: FOV, near: .1, far: 400, position: [0, 12, 16]}} style={{position: 'absolute', left: 0, top: 0}}>
      <Rig keys={camera}/>
      {children}
    </ThreeCanvas>
    {labels.map((l, i) => {
      const [x, y] = project(camera, frame, l.at, width, height);
      const o = l.show === undefined ? 1 : interpolate(frame, [l.show, l.show + 4], [0, 1], clamp);
      return <div key={i} style={{position: 'absolute', left: x + (l.dx ?? 0), top: y + (l.dy ?? 0), opacity: o, color: PALETTE.ink, background: PALETTE.ground, padding: '2px 10px', ...TYPE.label, fontSize: l.size ?? TYPE.label.fontSize, whiteSpace: 'nowrap'}}>{l.text}</div>;
    })}
  </>;
}

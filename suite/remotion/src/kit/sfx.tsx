import React from 'react';
import {Sequence, random, staticFile, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import catalog from '../../public/sfx/catalog.json';

// The studio's sound effects (public/sfx, synthesised, no licence attached).
// Each entry says what it is for and a default volume that sits under the voice.
export type SfxName = keyof typeof catalog;
export const SFX = catalog;
export const SFX_NAMES = Object.keys(catalog) as SfxName[];

/** One effect starting at `at` (frames, relative to the surrounding Sequence; may be negative to lead a cut).
 *  `volume` multiplies the catalog default. `vary` (semitones, 2-3 suits pops and clicks) gives this cue its own
 *  pitch and a gain within 1.5 dB, so repeats don't sound copy-pasted; it is seeded by name and frame, and the pitch
 *  is applied when rendering (Studio preview plays the original). Land impacts on the visual's settle frame or up to
 *  2 frames after it, never earlier: viewers notice sound that leads the picture sooner than sound that trails it. */
export function Sfx({name, at = 0, volume = 1, vary = 0}: {name: SfxName; at?: number; volume?: number; vary?: number}) {
  const {fps} = useVideoConfig();
  const info = catalog[name];
  if (!info) throw new Error(`Unknown sound effect "${String(name)}". Choose from: ${SFX_NAMES.join(', ')}`);
  const key = `${String(name)}-${Math.round(at)}`;
  const tone = vary ? Math.pow(2, (random(`sfx-tone-${key}`) - .5)*2*vary/12) : undefined;
  const gain = vary ? Math.pow(10, (random(`sfx-gain-${key}`) - .5)*3/20) : 1;
  return <Sequence from={Math.round(at)} durationInFrames={Math.ceil(info.seconds*fps) + 2} layout="none" name={`sfx: ${name}`}>
    <Audio src={staticFile(`sfx/${info.file}`)} volume={info.volume*volume*gain} toneFrequency={tone}/>
  </Sequence>;
}
export type SfxCue = {name: SfxName; at: number; volume?: number; vary?: number};
/** Many cues at once: <SfxTrack cues={[{name: 'click', at: 42}, {name: 'pop', at: 88}]}/> */
export function SfxTrack({cues}: {cues: readonly SfxCue[]}) {
  return <>{cues.map((cue, i) => <Sfx key={`${cue.name}-${cue.at}-${i}`} {...cue}/>)}</>;
}

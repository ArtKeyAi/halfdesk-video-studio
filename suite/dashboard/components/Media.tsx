// Media previews: a render or a clip plays in place, a photo shows, music plays; files are served by the app.
import { AudioIcon, fileUrl, ImageIcon, VideoIcon } from '@halfdesk/dashboard';
import type { CSSProperties } from 'react';

const isVideo = (path: string) => /\.(mp4|mov|m4v|webm)$/i.test(path);
const isAudio = (path: string) => /\.(mp3|wav|m4a|ogg|flac)$/i.test(path);
const isImage = (path: string) => /\.(png|jpe?g|webp|gif)$/i.test(path);

/** A render or a clip, with controls, in its own shape (9:16 stays narrow). */
export function VideoPlayer({ path, aspect = '16:9', version, maxHeight = 520, poster }: { path: string; aspect?: string; version?: string | number; maxHeight?: number; poster?: string }) {
  const portrait = aspect === '9:16';
  const style: CSSProperties = {
    aspectRatio: portrait ? '9 / 16' : aspect === '1:1' ? '1 / 1' : '16 / 9',
    maxHeight,
    width: portrait ? 'auto' : '100%',
    height: portrait ? maxHeight : 'auto',
    maxWidth: '100%',
    background: 'var(--bg-emphasis)',
  };
  return (
    <video
      key={`${path}${version ?? ''}`}
      src={`${fileUrl(path)}${version ? `?v=${version}` : ''}`}
      poster={poster ? fileUrl(poster) : undefined}
      controls
      preload={poster ? 'none' : 'metadata'}
      className="block rounded-md"
      style={style}
    />
  );
}

/** A small preview of any media file, or its kind's icon when there's nothing to show. */
export function Thumb({ path, preview, kind, ratio = '16 / 9', className = '' }: { path?: string; preview?: string; kind?: string; ratio?: string; className?: string }) {
  const image = preview && isImage(preview) ? preview : path && isImage(path) ? path : null;
  const box: CSSProperties = { aspectRatio: ratio, background: 'var(--bg-muted)' };
  if (image) {
    return (
      <div className={`w-full overflow-hidden rounded-sm ${className}`} style={box}>
        <img src={fileUrl(image)} alt="" loading="lazy" className="block w-full h-full object-cover" />
      </div>
    );
  }
  if (path && isVideo(path)) {
    return (
      <div className={`w-full overflow-hidden rounded-sm ${className}`} style={box}>
        <video src={`${fileUrl(path)}#t=0.5`} preload="metadata" muted className="block w-full h-full object-cover" />
      </div>
    );
  }
  const Icon = kind === 'music' || kind === 'sound' || (path && isAudio(path)) ? AudioIcon : kind === 'footage' ? VideoIcon : ImageIcon;
  return (
    <div className={`flex w-full items-center justify-center rounded-sm text-fg-tertiary ${className}`} style={box}>
      <Icon width={20} height={20} />
    </div>
  );
}

/** The right player for a file: video, audio or image. */
export function MediaPlayer({ path, aspect }: { path: string; aspect?: string }) {
  if (isVideo(path)) return <VideoPlayer path={path} aspect={aspect} maxHeight={460} />;
  if (isAudio(path)) return <audio src={fileUrl(path)} controls preload="metadata" className="w-full" />;
  if (isImage(path)) return <img src={fileUrl(path)} alt="" className="block w-full rounded-md object-contain" style={{ maxHeight: 460, background: 'var(--bg-muted)' }} />;
  return null;
}

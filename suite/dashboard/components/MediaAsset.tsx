// The media library's pieces: an asset as a card (preview, title, credit, source and licence), and its details in a
// sheet (the player, the credit and licence said plainly, the file, and the video it's used in).
import { Button, fileUrl, type RecordRow } from '@halfdesk/dashboard';
import type { ReactNode } from 'react';
import { clock, field, momentLabel, num } from './format';
import { MediaPlayer, Thumb } from './Media';

export const KINDS: Record<string, string> = {
  footage: 'Footage',
  photo: 'Photo',
  screenshot: 'Screenshot',
  music: 'Music',
  sound: 'Sound',
  logo: 'Logo',
  'ai-image': 'AI image',
  motion: 'Motion graphic',
  upload: 'Upload',
};

export const SOURCES: Record<string, string> = {
  pexels: 'Pexels',
  pixabay: 'Pixabay',
  openverse: 'Openverse',
  web: 'Web page',
  upload: 'Your file',
  ai: 'AI image',
  studio: 'The studio',
};

const isVideo = (path: string) => /\.(mp4|mov|m4v|webm)$/i.test(path);
const isAudio = (path: string) => /\.(mp3|wav|m4a|ogg|flac)$/i.test(path);
const isImage = (path: string) => /\.(png|jpe?g|webp|gif)$/i.test(path);

export const kindName = (row: RecordRow) => KINDS[field(row, 'kind')] ?? (field(row, 'kind') || 'Media');
export const sourceName = (row: RecordRow) => SOURCES[field(row, 'source')] ?? (field(row, 'source') || 'Unknown source');
export const assetTitle = (row: RecordRow) => field(row, 'title') || field(row, 'path').split('/').pop() || row.id;

/** A clip's or a track's length, for the kinds that have one. */
export function assetLength(row: RecordRow): string | null {
  const kind = field(row, 'kind');
  const length = num(row, 'length');
  if (!length || !(kind === 'music' || kind === 'sound' || kind === 'footage' || kind === 'motion')) return null;
  return clock(length);
}

/** The shape of a clip, from its size: tall is 9:16, square 1:1, else 16:9. */
export function aspectOf(row: RecordRow): string {
  const width = num(row, 'width');
  const height = num(row, 'height');
  if (!width || !height) return '16:9';
  if (height > width * 1.1) return '9:16';
  if (Math.abs(width - height) <= width * 0.1) return '1:1';
  return '16:9';
}

/** What the credit means for this asset, in plain words. */
export function creditNote(row: RecordRow): string {
  const source = field(row, 'source');
  const license = field(row, 'license');
  if (/\bcc[\s-]*by\b/i.test(license)) {
    return 'CC BY means it must be credited. Export adds this credit to the post text it writes for each platform, ready to paste into the description.';
  }
  if (source === 'pexels' || source === 'pixabay') {
    return `${SOURCES[source] ?? source} needs no credit, but the studio adds one to the video’s description anyway: it’s polite, and it keeps a record of where the clip came from.`;
  }
  if (/\bcc0\b|public domain/i.test(license)) return 'CC0 is free to use with no credit. The studio still lists it in the post text Export writes.';
  if (source === 'upload') return 'Your own file. If someone else made it, credit them the way they asked.';
  if (source === 'web') return 'A screenshot of a web page, kept with its link and when it was taken. The post text names the site; check the site’s terms before you publish.';
  if (source === 'ai') return 'Made with your images API. No credit is needed, but check your provider’s terms before commercial use.';
  if (source === 'studio') return 'Made by the studio from your brand kit. No credit needed.';
  return 'Check the licence before you publish, and credit the maker if it asks you to.';
}

/** One asset as a card: its preview, title, credit, and source with licence. */
export function AssetCard({ row, onOpen }: { row: RecordRow; onOpen: (row: RecordRow) => void }) {
  const title = assetTitle(row);
  const credit = field(row, 'credit');
  const meta = [sourceName(row), field(row, 'license')].filter(Boolean).join(' · ');
  const length = assetLength(row);
  return (
    <button
      type="button"
      onClick={() => onOpen(row)}
      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-md border border-border bg-bg p-2 text-left transition-colors duration-120 ease-out hover:bg-bg-subtle"
    >
      <Thumb path={field(row, 'path') || undefined} preview={field(row, 'preview') || undefined} kind={field(row, 'kind') || undefined} />
      <div className="flex min-w-0 flex-col gap-0.5 px-1 pb-1">
        <span className="line-clamp-2 font-medium" title={title}>
          {title}
        </span>
        <span className="truncate text-caption text-fg-secondary" title={credit || 'No credit'}>
          {credit || 'No credit'}
        </span>
        <span className="flex min-w-0 items-center justify-between gap-2 text-caption text-fg-tertiary">
          <span className="truncate" title={meta}>
            {meta}
          </span>
          {length && <span className="shrink-0 tabular-nums">{length}</span>}
        </span>
      </div>
    </button>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-baseline gap-4 py-2.5">
      <dt className="w-24 shrink-0 text-label text-fg-secondary">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

/** The asset's sheet: the player, then its facts, then what the credit means. */
export function AssetDetails({ row, videoTitle, onOpenVideo }: { row: RecordRow; videoTitle: string | null; onOpenVideo: (slug: string) => void }) {
  const path = field(row, 'path');
  const preview = field(row, 'preview');
  const credit = field(row, 'credit');
  const creditUrl = field(row, 'creditUrl');
  const width = num(row, 'width');
  const height = num(row, 'height');
  const length = num(row, 'length');
  const video = field(row, 'video');
  const playable = path && (isVideo(path) || isAudio(path) || isImage(path));
  return (
    <div className="flex flex-col gap-6">
      {playable ? (
        <div className="flex justify-center rounded-md bg-bg-muted">
          <MediaPlayer path={path} aspect={aspectOf(row)} />
        </div>
      ) : preview && isImage(preview) ? (
        <img src={fileUrl(preview)} alt="" className="block w-full rounded-md object-contain" style={{ maxHeight: 460, background: 'var(--bg-muted)' }} />
      ) : null}
      <dl className="divide-y divide-border border-y border-border">
        <Fact label="Credit">
          {credit ? (
            /^https?:\/\//i.test(creditUrl) ? (
              <a href={creditUrl} target="_blank" rel="noreferrer" className="line-clamp-2 underline" title={`${credit} (${creditUrl})`}>
                {credit}
              </a>
            ) : (
              <span className="line-clamp-2" title={credit}>
                {credit}
              </span>
            )
          ) : (
            <span className="text-fg-tertiary">No credit</span>
          )}
        </Fact>
        <Fact label="Licence">
          <span className="line-clamp-2" title={field(row, 'license')}>
            {field(row, 'license') || '–'}
          </span>
        </Fact>
        <Fact label="Source">
          {sourceName(row)} · {kindName(row)}
        </Fact>
        {Boolean(width || height || length) && (
          <Fact label="Size">
            <span className="tabular-nums">
              {[width && height ? `${width} × ${height}` : null, length ? clock(length) : null].filter(Boolean).join(' · ')}
            </span>
          </Fact>
        )}
        {field(row, 'capturedAt') && (
          <Fact label="Captured">
            <span className="tabular-nums">{momentLabel(field(row, 'capturedAt'))}</span>
          </Fact>
        )}
        {field(row, 'query') && (
          <Fact label="Found with">
            <span className="line-clamp-2" title={field(row, 'query')}>
              “{field(row, 'query')}”
            </span>
          </Fact>
        )}
        <Fact label="File">
          {path ? (
            <span className="block truncate font-mono text-mono" title={path}>
              {path}
            </span>
          ) : (
            <span className="text-fg-tertiary">No file</span>
          )}
        </Fact>
        <Fact label="Used in">
          {video ? (
            <span className="flex min-w-0 items-center justify-between gap-3">
              <span className="min-w-0 truncate" title={videoTitle ?? video}>
                {videoTitle ?? video}
              </span>
              <Button size="sm" variant="ghost" onClick={() => onOpenVideo(video)}>
                Open video
              </Button>
            </span>
          ) : (
            <span className="text-fg-tertiary">Not in a video yet</span>
          )}
        </Fact>
      </dl>
      <div className="flex flex-col gap-1">
        <h3 className="text-title-sm">About the credit</h3>
        <p className="text-fg-secondary">{creditNote(row)}</p>
      </div>
    </div>
  );
}

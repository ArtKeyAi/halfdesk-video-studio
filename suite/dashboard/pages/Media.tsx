// The media library: footage, photos, music and graphics, each with its source, licence and credit. Search stock,
// add your own files, or make an AI image; a card opens its details with the player and what the credit means.
import {
  ActionButton,
  Button,
  EmptyState,
  FolderIcon,
  Notice,
  openFile,
  Page,
  plural,
  revealFile,
  SearchInput,
  Segmented,
  Sheet,
  Skeleton,
  useCollection,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { AssetCard, AssetDetails, assetTitle, kindName, sourceName } from '../components/MediaAsset';
import { field } from '../components/format';
import { useOpenVideo } from '../components/studio';

type Filter = 'all' | 'footage' | 'photo' | 'screenshot' | 'music' | 'upload' | 'ai';

const FILTERS: Array<{ value: Filter; label: string; kinds: string[] | null }> = [
  { value: 'all', label: 'All', kinds: null },
  { value: 'footage', label: 'Footage', kinds: ['footage'] },
  { value: 'photo', label: 'Photos', kinds: ['photo'] },
  { value: 'screenshot', label: 'Screenshots', kinds: ['screenshot'] },
  { value: 'music', label: 'Music', kinds: ['music', 'sound'] },
  { value: 'upload', label: 'Uploads', kinds: ['upload', 'logo'] },
  { value: 'ai', label: 'AI images', kinds: ['ai-image'] },
];

const PAGE = 48;
const fold = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

export function Media() {
  const assets = useCollection('assets', { limit: 1000 });
  const videos = useCollection('videos', { limit: 1000 });
  const openVideo = useOpenVideo();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [shownCount, setShownCount] = useState(PAGE);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<RecordRow | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const rows = assets.data ?? [];
  const texts = useMemo(
    () => new Map(rows.map((row) => [row.id, fold([field(row, 'title'), field(row, 'credit'), field(row, 'query'), field(row, 'license'), sourceName(row), kindName(row)].join(' '))])),
    [rows],
  );
  const kinds = FILTERS.find((f) => f.value === filter)?.kinds ?? null;
  const terms = fold(query).split(/\s+/).filter(Boolean);
  const matching = rows.filter((row) => (!kinds || kinds.includes(field(row, 'kind'))) && terms.every((term) => (texts.get(row.id) ?? '').includes(term)));
  const visible = matching.slice(0, shownCount);
  const titleOfVideo = (slug: string) => field(videos.data?.find((v) => v.id === slug), 'title') || null;

  const openAsset = (row: RecordRow) => {
    setShown(row);
    setFileError(null);
    setOpen(true);
  };
  const tryFile = async (action: () => Promise<void>) => {
    setFileError(null);
    try {
      await action();
    } catch (e) {
      setFileError(e instanceof Error ? e.message : String(e));
    }
  };
  // The sheet keeps the row it opened with, refreshed when the row changes.
  const current = shown ? (rows.find((row) => row.id === shown.id) ?? shown) : null;
  const currentPath = current ? field(current, 'path') : '';

  let body;
  if (assets.error) {
    body = <Notice tone="failed">{assets.error}</Notice>;
  } else if (assets.loading && !assets.data) {
    body = (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  } else if (rows.length === 0) {
    body = (
      <EmptyState icon={FolderIcon} title="No media yet">
        Search stock for free footage and photos from Pixabay or Pexels, find music, or put your own files in media/uploads and choose Add my media.
      </EmptyState>
    );
  } else {
    body = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented<Filter>
            aria-label="Kind of media"
            value={filter}
            onValueChange={(value) => {
              setFilter(value);
              setShownCount(PAGE);
            }}
            options={FILTERS.map(({ value, label }) => ({ value, label }))}
          />
          <div className="min-w-0 flex-1" style={{ minWidth: 200, maxWidth: 360 }}>
            <SearchInput
              value={query}
              onChange={(value) => {
                setQuery(value);
                setShownCount(PAGE);
              }}
              placeholder="Search titles, credits or searches"
              label="Search media"
              className="w-full"
            />
          </div>
          <span className="ml-auto text-caption text-fg-secondary tabular-nums">
            {matching.length === rows.length ? plural(rows.length, 'item', 'items') : `${matching.length} of ${rows.length}`}
          </span>
        </div>
        {matching.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-md border border-border p-6">
            <p className="text-fg-secondary">
              {terms.length > 0 ? `Nothing matches “${query.trim()}”${kinds ? ` in ${FILTERS.find((f) => f.value === filter)?.label ?? 'this kind'}` : ''}.` : `No ${FILTERS.find((f) => f.value === filter)?.label.toLowerCase() ?? 'media'} yet.`}{' '}
              {filter === 'ai' && terms.length === 0
                ? 'Make an AI image adds one, after you approve its cost.'
                : filter === 'upload' && terms.length === 0
                  ? 'Put your own files in media/uploads, then choose Add my media.'
                  : filter === 'music' && terms.length === 0
                    ? 'Search stock with the kind set to music finds free tracks (CC0 or CC BY).'
                    : filter === 'screenshot' && terms.length === 0
                      ? 'Capture screenshots, on a video’s Media tab, saves a site or product page as a picture with its link (uses your browser).'
                      : 'Try another word, or another kind.'}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              Show all media
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {visible.map((row) => (
              <AssetCard key={row.id} row={row} onOpen={openAsset} />
            ))}
          </div>
        )}
        {matching.length > visible.length && (
          <div className="flex justify-center">
            <Button variant="secondary" onClick={() => setShownCount((n) => n + PAGE)}>
              Show {Math.min(PAGE, matching.length - visible.length)} more
            </Button>
          </div>
        )}
        <p className="text-caption text-fg-tertiary" style={{ maxWidth: 720 }}>
          Pexels and Pixabay need no credit, but the studio adds one to each video’s description anyway. CC BY music must be credited: Export adds every credit to the post text it writes for each platform.
        </p>
      </div>
    );
  }

  return (
    <Page
      title="Media"
      description="Footage, photos, screenshots, music and graphics, each with its source, licence and credit."
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => void tryFile(() => revealFile({ path: 'media/uploads' }))}>
            Open uploads folder
          </Button>
          <ActionButton name="generate-image">Make an AI image</ActionButton>
          <ActionButton name="scan-media">Add my media</ActionButton>
          <ActionButton name="search-media" variant="primary">
            Search stock
          </ActionButton>
        </div>
      }
    >
      {fileError && !open && <Notice tone="failed">{fileError}</Notice>}
      {body}
      <Sheet
        open={open && current !== null}
        onOpenChange={setOpen}
        size="lg"
        title={current ? assetTitle(current) : ''}
        description={current ? `${kindName(current)} · ${sourceName(current)}` : undefined}
        actions={
          currentPath ? (
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void tryFile(() => openFile({ path: currentPath }))}>Open file</Button>
              <Button variant="ghost" onClick={() => void tryFile(() => revealFile({ path: currentPath }))}>
                Show in folder
              </Button>
            </div>
          ) : undefined
        }
      >
        {current && (
          <div className="flex flex-col gap-4">
            {fileError && <Notice tone="failed">{fileError}</Notice>}
            <AssetDetails
              row={current}
              videoTitle={titleOfVideo(field(current, 'video'))}
              onOpenVideo={(slug) => {
                setOpen(false);
                openVideo(slug);
              }}
            />
          </div>
        )}
      </Sheet>
    </Page>
  );
}

// Brand kit's lower half: the brand rendered for real (Preview brand's stills, intro and end screen), and the channel
// documents the writers read before every script.
import {
  ActionButton,
  Button,
  DocumentView,
  fileUrl,
  Notice,
  openFile,
  Section,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useFiles,
  type DashboardFile,
} from '@halfdesk/dashboard';
import { useState } from 'react';
import { bust, sentence } from './format';
import { VideoPlayer } from './Media';

const stillName = (file: DashboardFile) => sentence((file.path.split('/').pop() ?? '').replace(/\.png$/i, '').replace(/^\d+-/, '').replace(/[-_]+/g, ' '));

export function BrandPreviews({ dirty }: { dirty: boolean }) {
  const files = useFiles('brand/previews/*');
  const all = files.data ?? [];
  const stills = all.filter((file) => /\.png$/i.test(file.path)).sort((a, b) => a.path.localeCompare(b.path));
  const intro = all.find((file) => /\/intro\.mp4$/i.test(file.path));
  const outro = all.find((file) => /\/end-screen\.mp4$/i.test(file.path));
  // The editorial look's stills are numbered, and tall like a short.
  const tall = stills.length > 0 && stills.every((file) => /\/\d+-[^/]+$/.test(file.path));
  const newest = all.reduce((max, file) => Math.max(max, file.modifiedAt), 0);
  return (
    <Section
      title="Previews"
      description={
        dirty
          ? 'Save first: Preview brand renders from the saved brand kit.'
          : 'A still of each kind of scene, drawn in your brand. It takes about a minute.'
      }
      actions={<ActionButton name="preview-brand">Preview brand</ActionButton>}
    >
      {files.error ? (
        <Notice tone="failed">{files.error}</Notice>
      ) : files.loading && !files.data ? (
        <Skeleton className="h-48 w-full" />
      ) : all.length === 0 ? (
        <div className="rounded-md border border-border p-6">
          <p className="text-fg-secondary" style={{ maxWidth: 560 }}>
            No previews yet. Preview brand draws each kind of scene with your colours, font and logo, so you can see them before a real video uses them.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {(intro || outro) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[
                { file: intro, title: 'Intro' },
                { file: outro, title: 'End screen' },
              ].map(({ file, title }) =>
                file ? (
                  <figure key={title} className="flex min-w-0 flex-col gap-2">
                    <VideoPlayer path={file.path} aspect="16:9" version={file.modifiedAt} maxHeight={320} />
                    <figcaption className="text-caption text-fg-secondary">{title}</figcaption>
                  </figure>
                ) : null,
              )}
            </div>
          )}
          {stills.length > 0 && (
            <div className={tall ? 'grid grid-cols-3 gap-4 lg:grid-cols-5' : 'grid grid-cols-2 gap-4 lg:grid-cols-3'}>
              {stills.map((file) => (
                <figure key={file.path} className="flex min-w-0 flex-col gap-2">
                  <button type="button" className="block cursor-pointer overflow-hidden rounded-md border border-border" onClick={() => void openFile({ path: file.path })} title={`Open ${file.path}`}>
                    <img src={`${fileUrl(file.path)}${bust(file.modifiedAt)}`} alt={stillName(file)} loading="lazy" className="block w-full object-cover" style={{ aspectRatio: tall ? '9 / 16' : '16 / 9', background: 'var(--bg-muted)' }} />
                  </button>
                  <figcaption className="truncate text-caption text-fg-secondary" title={file.path}>
                    {stillName(file)}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
          {newest > 0 && <p className="text-caption text-fg-tertiary">Rendered {new Date(newest).toLocaleString()}.</p>}
        </div>
      )}
    </Section>
  );
}

const DOCS = [
  { value: 'profile', label: 'Channel profile', path: 'brand/profile.md', about: 'Who the channel is for, its pillars and its platforms. Ideas and plans start here.' },
  { value: 'voice', label: 'Voice guide', path: 'brand/voice-guide.md', about: 'How the scripts sound: words to use and to avoid, and how sentences run.' },
  {
    value: 'experience',
    label: 'Experience',
    path: 'brand/experience.md',
    about: 'Your own stories, tests and opinions. It’s the only place first-hand stories come from: the studio never invents them, so the more you write here, the more the scripts sound like you.',
  },
];

export function BrandDocuments() {
  const [tab, setTab] = useState('profile');
  const [error, setError] = useState<string | null>(null);
  return (
    <Section
      title="Channel and voice"
      description="What the writers read before every script. Experience is the only place first-hand stories come from: the studio never invents them. Edit them in your own editor; this page updates as you save."
    >
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          {DOCS.map((doc) => (
            <TabsTrigger key={doc.value} value={doc.value}>
              {doc.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {DOCS.map((doc) => (
          <TabsContent key={doc.value} value={doc.value}>
            <div className="flex flex-col gap-4 pt-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-0.5" style={{ maxWidth: 560 }}>
                  <span className="font-mono text-mono text-fg-secondary">{doc.path}</span>
                  <p className="text-fg-secondary">{doc.about}</p>
                </div>
                <Button
                  onClick={() => {
                    setError(null);
                    openFile({ path: doc.path }).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
                  }}
                >
                  Open to edit
                </Button>
              </div>
              {error && <Notice tone="failed">{error}</Notice>}
              <div className="rounded-md border border-border p-6">
                <DocumentView path={doc.path} />
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </Section>
  );
}

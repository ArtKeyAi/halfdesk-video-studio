// One video's workspace: its stages and next step, then Overview, Script, Storyboard, Media, Renders, Thumbnails and
// Publish, each with the verbs that move it on.
import {
  ActionButton,
  Button,
  ChevronLeftIcon,
  DocumentView,
  EmptyState,
  fileUrl,
  formatBytes,
  Grid,
  Input,
  LoadingButton,
  Notice,
  Page,
  PlayIcon,
  Popover,
  PopoverContent,
  PopoverTrigger,
  revealFile,
  runAction,
  Section,
  Skeleton,
  StatusDot,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  upsertRecord,
  useBundle,
  useCollection,
  useDocument,
  useFiles,
  useJsonFile,
  WorkflowButton,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useState, type ReactNode } from 'react';
import { clock, dayLabel, field, num, PLATFORMS, platformNames, sentence, siteName } from './format';
import { ChangeBox, HookPicker } from './Direct';
import { seriesName, useSeriesNames } from './IdeaForms';
import { Thumb, VideoPlayer } from './Media';
import { Stages } from './StageBar';
import { ReleaseStatus, Score, StatusLabel, VideoStatus } from './Status';
import { REVIEW } from './studio';
import { EditFileButton, jsonProblem, PostKit, ScheduleButton } from './VideoForms';
import { ReadWithElevenLabs, useVoiceName } from './VoicePicker';
import { Research, Shots, Tip } from './Web';

interface Scene {
  id: string;
  say?: string;
  headline?: string;
  field?: string;
  seconds?: number;
  visual?: { kind?: string; template?: string; query?: string; url?: string; focus?: string; click?: boolean; asset?: string | null; credit?: string; props?: Record<string, unknown> };
  overlay?: { template?: string };
  transition?: string;
  captions?: boolean;
}
interface Storyboard {
  aspect?: string;
  captions?: string;
  music?: { mood?: string; asset?: string | null; credit?: string };
  scenes?: Scene[];
}
interface Segments {
  engine?: string;
  voice?: string;
  voiceName?: string;
  /** Its voice or model was picked for this video alone. */
  own?: boolean;
  model?: string;
  duration?: number;
  segments?: unknown[];
}
interface Finding {
  line: number;
  rule: string;
  text: string;
  fix: string;
}
interface ScriptCheck {
  score: number;
  words: number;
  seconds: number;
  target: number | null;
  fits: boolean;
  findings: Finding[];
}

const VOICE_NAMES: Record<string, string> = { elevenlabs: 'ElevenLabs', system: "This computer's voice", kokoro: 'Kokoro', piper: 'Piper', server: 'Local voice server' };
/** Who read the script, and for how long. */
const voiceLine = (voice: Segments | undefined) => (voice?.engine ? `${VOICE_NAMES[voice.engine] ?? sentence(voice.engine)}, ${clock(voice.duration)}` : 'Not voiced yet');

function Facts({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid gap-x-4 gap-y-2" style={{ gridTemplateColumns: 'minmax(0, 9rem) minmax(0, 1fr)' }}>
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-fg-secondary">{label}</dt>
          <dd className="min-w-0 truncate" title={typeof value === 'string' ? value : undefined}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The video's main next step, as the page's one primary button. */
function PrimaryStep({ row, slug }: { row: RecordRow | undefined; slug: string }) {
  const status = field(row, 'status') || 'planned';
  if (!row) return null;
  if (status === 'planned' || status === 'scripting')
    return (
      <WorkflowButton workflow="write-script" collection="videos" record={row} inputs={{ slug }} variant="primary">
        Write script
      </WorkflowButton>
    );
  // The hook picker below is the page's one next step.
  if (status === 'approval') return null;
  if (status === 'voicing')
    return (
      <WorkflowButton workflow="build-video" collection="videos" record={row} inputs={{ slug }} variant="primary">
        Make the video
      </WorkflowButton>
    );
  if (status === 'visuals' || status === 'editing' || status === 'rendering')
    return (
      <ActionButton name="render" collection="videos" record={row} inputs={{ slug, quality: 'draft', aspect: 'storyboard' }} variant="primary">
        Render draft
      </ActionButton>
    );
  if (status === 'ready')
    return (
      <ActionButton name="render" collection="videos" record={row} inputs={{ slug, quality: 'final', aspect: 'storyboard' }} variant="primary">
        Render final
      </ActionButton>
    );
  return (
    <ActionButton name="export" collection="videos" record={row} inputs={{ slug, platform: 'all' }} variant="primary">
      Export again
    </ActionButton>
  );
}

function Overview({ row, slug, storyboard, voice }: { row: RecordRow | undefined; slug: string; storyboard: Storyboard | undefined; voice: Segments | undefined }) {
  const bundle = useBundle('videos', slug);
  const render = field(row, 'render');
  const renders = useFiles(render || `videos/${slug}/renders/__none__.mp4`);
  const exists = Boolean(render) && (renders.data?.length ?? 0) > 0;
  const scenes = storyboard?.scenes ?? [];
  const media = scenes.filter((s) => ['footage', 'photo', 'ai-image', 'file', 'screenshot'].includes(s.visual?.kind ?? ''));
  const found = media.filter((s) => s.visual?.asset).length;
  const aspect = field(row, 'aspect') || storyboard?.aspect || '9:16';
  const names = useSeriesNames();
  const history = useCollection('renders', { where: { video: slug }, limit: 200 });
  const latest = [...(history.data ?? [])].sort((a, b) => (num(b, 'version') ?? 0) - (num(a, 'version') ?? 0))[0];
  return (
    <div className="flex flex-col gap-8">
    {exists && field(latest, 'notes') && <Notice>{field(latest, 'notes')}</Notice>}
    <Grid columns="main-aside" gap={8}>
      <Section title="Latest render">
        {exists ? (
          <VideoPlayer path={render} aspect={aspect} version={renders.data?.[0]?.modifiedAt} maxHeight={480} poster={field(row, 'thumbnail') || undefined} />
        ) : (
          <EmptyState
            icon={PlayIcon}
            title="Not rendered yet"
            action={
              <ActionButton name="render" inputs={{ slug, quality: 'draft', aspect: 'storyboard' }}>
                Render draft
              </ActionButton>
            }
          >
            A draft renders in seconds once the video has a storyboard and a voice.
          </EmptyState>
        )}
      </Section>
      <div className="flex min-w-0 flex-col gap-8">
        <Section title="About this video">
          <Facts
            items={[
              ['Length', clock(num(row, 'length'))],
              ['Version', num(row, 'version') ? `v${num(row, 'version')}` : '–'],
              ['Reads human', <Score key="s" value={row?.fields.humanScore} />],
              ['Voice', voiceLine(voice)],
              ['Scenes', scenes.length ? `${scenes.length}, ${media.length ? `${found} of ${media.length} with their picture` : 'all type'}` : 'No storyboard yet'],
              ['Drawn by', field(latest, 'engine') === 'remotion' ? 'Remotion' : field(latest, 'engine') ? 'The built-in engine' : '–'],
              ['Music', storyboard?.music?.credit ?? (storyboard?.music?.mood ? `Not found yet (${storyboard.music.mood})` : '–')],
              ['Series', seriesName(names, field(row, 'series')) || '–'],
              ['Goes out', dayLabel(row?.fields.publishDate)],
            ]}
          />
        </Section>
        {exists && <ChangeBox slug={slug} />}
        <Section title="Files" description={bundle.data ? `${bundle.data.done} of ${bundle.data.total} parts` : undefined}>
          {bundle.loading && !bundle.data ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <ul className="flex flex-col gap-1">
              {(bundle.data?.parts ?? []).map((part) => (
                <li key={part.file} className="flex items-center gap-2">
                  <StatusDot tone={part.present ? 'running' : 'idle'} />
                  <span className={part.present ? 'text-fg' : 'text-fg-tertiary'}>{part.title ?? part.file}</span>
                  {part.optional && !part.present && <span className="text-caption text-fg-tertiary">optional</span>}
                </li>
              ))}
            </ul>
          )}
        </Section>
        <div className="flex flex-wrap gap-2">
          {['planned', 'scripting'].includes(field(row, 'status') || 'planned') ? (
            <WorkflowButton workflow="make-video" inputs={{ slug, title: field(row, 'title'), format: field(row, 'format') || 'short' }}>
              Write it with the agents
            </WorkflowButton>
          ) : (
            field(row, 'status') !== 'approval' && (
              <WorkflowButton workflow="build-video" inputs={{ slug }}>
                {exists ? 'Make it again' : 'Finish with the agents'}
              </WorkflowButton>
            )
          )}
          {row && <ScheduleButton video={row} variant="secondary" size="md" />}
          {field(row, 'format') === 'long' && row && (
            <WorkflowButton workflow="repurpose" collection="videos" record={row} inputs={{ slug }}>
              Cut shorts
            </WorkflowButton>
          )}
          <Button variant="ghost" onClick={() => void revealFile({ path: `videos/${slug}` }).catch(() => undefined)}>
            Show folder
          </Button>
          <ActionButton name="delete-video" inputs={{ slug }} variant="ghost">
            Delete video
          </ActionButton>
        </div>
      </div>
    </Grid>
    </div>
  );
}

/** A document under a heading: ours, unless the document opens with its own ("# Brief"), so it isn't said twice. */
function DocSection({ title, path, actions }: { title: string; path: string; actions?: ReactNode }) {
  const doc = useDocument(path);
  const ownHeading = /^\s*#\s/.test(doc.data?.body ?? '');
  return (
    <Section title={ownHeading ? undefined : title} actions={actions}>
      <DocumentView path={path} />
    </Section>
  );
}

function ScriptTab({ slug, row }: { slug: string; row: RecordRow | undefined }) {
  const files = useFiles(`videos/${slug}/*.md`);
  const has = (name: string) => (files.data ?? []).some((f) => f.path.endsWith(`/${name}`));
  const [check, setCheck] = useState<ScriptCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = () => {
    setChecking(true);
    setError(null);
    runAction('check-script', { slug })
      .then((result) => {
        if (result.kind !== 'quick') return;
        if (result.ok) setCheck(result.output as ScriptCheck);
        else setError(result.error ?? result.summary ?? 'The check failed.');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setChecking(false));
  };
  if (files.loading && !files.data) return <Skeleton className="h-40 w-full" />;
  if (!has('script.md')) {
    return (
      <div className="flex flex-col gap-8">
        <EmptyState
          icon={PlayIcon}
          title="No script yet"
          action={
            row && (
              <WorkflowButton workflow="write-script" collection="videos" record={row} inputs={{ slug }}>
                Write script
              </WorkflowButton>
            )
          }
        >
          The scriptwriter writes the brief and a script that sounds like you, from the idea, your notes, its research and your brand files. It never invents facts.
        </EmptyState>
        <Research slug={slug} has={has('research.md')} />
      </div>
    );
  }
  return (
    <Grid columns="main-aside" gap={8}>
      <Section
        title="Script"
        actions={
          <div className="flex gap-2">
            <LoadingButton loading={checking} onClick={run} size="sm">
              Check script
            </LoadingButton>
            <EditFileButton
              path={`videos/${slug}/script.md`}
              title="Edit the script"
              label="Edit script"
              note="Check script again once you've changed it. The voice and the render keep the old words until you make them again."
            />
            {row && (
              <WorkflowButton workflow="write-script" collection="videos" record={row} inputs={{ slug }} size="sm">
                Rewrite
              </WorkflowButton>
            )}
          </div>
        }
      >
        <DocumentView path={`videos/${slug}/script.md`} />
      </Section>
      <div className="flex min-w-0 flex-col gap-8">
        <Section title="Reads human" description="How natural the script sounds aloud, and whether it fits its length.">
          {error && <Notice tone="failed">{error}</Notice>}
          {!check && !error && (
            <p className="text-fg-secondary">
              {typeof row?.fields.humanScore === 'number' ? `Last check: ${row.fields.humanScore} out of 100. ` : ''}Check script lists the lines to fix.
            </p>
          )}
          {check && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline gap-4">
                <span className="text-title tabular-nums">{check.score}</span>
                <span className="text-fg-secondary">
                  {check.words} words · about {clock(check.seconds)}
                  {check.target ? ` for ${clock(check.target)}` : ''}
                </span>
                {!check.fits && <StatusLabel value="long" tone="waiting" label="Length doesn't fit" />}
              </div>
              {check.findings.length === 0 ? (
                <p className="text-fg-secondary">Nothing to fix.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {check.findings.slice(0, 8).map((f, i) => (
                    <li key={`${f.line}-${i}`} className="flex flex-col gap-1 py-2">
                      <span className="text-label">
                        Line {f.line} · {f.rule}
                      </span>
                      <span className="line-clamp-2 text-fg-secondary" title={f.text}>
                        {f.text}
                      </span>
                      <span className="text-caption text-fg-tertiary">{f.fix}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Section>
        {has('brief.md') && <DocSection title="Brief" path={`videos/${slug}/brief.md`} actions={<EditFileButton path={`videos/${slug}/brief.md`} title="Edit the brief" label="Edit brief" />} />}
        {has('hooks.md') && <DocSection title="Hooks" path={`videos/${slug}/hooks.md`} />}
        {field(row, 'status') !== 'approval' && <HookPicker slug={slug} again />}
        <Research slug={slug} has={has('research.md')} />
      </div>
    </Grid>
  );
}

function StoryboardTab({ slug, row, storyboard, loading, voice }: { slug: string; row: RecordRow | undefined; storyboard: Storyboard | undefined; loading: boolean; voice: Segments | undefined }) {
  const assets = useCollection('assets', { where: { video: slug }, limit: 500 });
  const voiceFile = useFiles(`videos/${slug}/voice/voiceover.wav`);
  const stills = useFiles('brand/previews/*.png');
  const stillOf = (template: string | undefined) => (stills.data ?? []).find((f) => template && f.path.replace(/^brand\/previews\/(?:\d+-)?/, '') === `${template}.png`)?.path;
  const previewOf = (asset: string | null | undefined) => (assets.data ?? []).find((a) => field(a, 'path') === asset);
  const cloud = voice?.engine === 'elevenlabs';
  const reader = useVoiceName(voice?.voice ?? '', voice?.voiceName).name;
  const scenes = storyboard?.scenes ?? [];
  // Screenshot scenes whose page isn't captured yet: they show their words until it is.
  const uncaptured = [...new Set(scenes.filter((s) => s.visual?.kind === 'screenshot' && !s.visual.asset && s.visual.url).map((s) => s.visual?.url ?? ''))];
  const actions = (
    <div className="flex flex-wrap gap-2">
      <ReadWithElevenLabs slug={slug} voice={cloud && voice?.own ? { id: voice.voice ?? '', name: voice.voiceName ?? '', model: voice.model ?? '' } : undefined} />
      <ActionButton name="voiceover" inputs={{ slug, engine: 'auto' }} size="sm" variant="secondary">
        This computer's voice
      </ActionButton>
      <ActionButton name="find-footage" inputs={{ slug }} size="sm" variant="secondary">
        Find footage
      </ActionButton>
      <ActionButton name="find-music" inputs={{ slug }} size="sm" variant="secondary">
        Find music
      </ActionButton>
      {row && (
        <WorkflowButton workflow="storyboard" collection="videos" record={row} inputs={{ slug }} size="sm">
          {scenes.length ? 'Storyboard again' : 'Storyboard'}
        </WorkflowButton>
      )}
    </div>
  );
  if (loading) return <Skeleton className="h-40 w-full" />;
  return (
    <div className="flex flex-col gap-8">
      <Section title="Voice" description={voice?.engine ? `${cloud && voice.voice ? `${reader} on ` : ''}${voiceLine(voice)}, ${voice.segments?.length ?? 0} sentences` : 'Not voiced yet.'} actions={actions}>
        {(voiceFile.data?.length ?? 0) > 0 ? (
          <audio src={`${fileUrl(`videos/${slug}/voice/voiceover.wav`)}?v=${voiceFile.data?.[0]?.modifiedAt ?? ''}`} controls preload="metadata" className="w-full" />
        ) : (
          <p className="text-fg-secondary">ElevenLabs reads the whole script in one take, once you approve its cost. This computer's voice is free. Both time every word.</p>
        )}
      </Section>
      <Section
        title="Scenes"
        description={storyboard?.music?.credit ? `Music: ${storyboard.music.credit}` : storyboard?.music?.mood ? `Music mood: ${storyboard.music.mood}` : undefined}
        actions={
          scenes.length > 0 ? (
            <EditFileButton
              path={`videos/${slug}/scenes.json`}
              title="Edit the scenes"
              label="Edit scenes"
              note="Each scene's visual (its search words, template or file) and transition. The spoken words come from the script: change them there."
              check={jsonProblem}
            />
          ) : undefined
        }
      >
        <Table<Scene>
          rows={scenes}
          rowKey={(scene, i) => `${scene.id}-${i}`}
          columns={[
            { key: 'n', title: '#', width: '56px', numeric: true, value: (s) => scenes.indexOf(s) + 1, render: (s) => scenes.indexOf(s) + 1 },
            {
              key: 'media',
              title: 'Picture',
              width: '120px',
              sortable: false,
              render: (s) => {
                const asset = previewOf(s.visual?.asset);
                const still = s.visual?.kind === 'motion' ? stillOf(s.visual.template) : undefined;
                return <Thumb path={s.visual?.asset ?? undefined} preview={still ?? (field(asset, 'preview') || undefined)} kind={s.visual?.kind} ratio="16 / 9" className="w-16" />;
              },
            },
            {
              key: 'say',
              title: 'Says',
              value: (s) => s.say ?? '',
              render: (s) => (
                <span className="line-clamp-3" title={s.say ?? ''}>
                  {s.say ?? (s.seconds ? `${s.seconds} s, no voice` : '–')}
                </span>
              ),
            },
            {
              key: 'visual',
              title: 'Visual',
              width: '200px',
              value: (s) => s.visual?.kind ?? '',
              render: (s) => {
                const v = s.visual ?? {};
                const label =
                  v.kind === 'motion'
                    ? `Motion: ${v.template ?? ''}`
                    : v.kind === 'color'
                      ? 'Brand colour'
                      : v.kind === 'screenshot'
                        ? `Real page or screen${v.url ? `: ${siteName(v.url)}` : ''}`
                        : `${sentence(v.kind ?? 'none')}: ${v.query ?? ''}`;
                const missing = ['footage', 'photo', 'ai-image', 'screenshot'].includes(v.kind ?? '') && !v.asset;
                return (
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate" title={label}>
                      {label}
                    </span>
                    {missing && <span className="text-caption text-fg-tertiary">{v.kind === 'screenshot' ? 'Not captured yet; shows its words' : 'Not found yet; shows its words'}</span>}
                    {v.focus && <span className="line-clamp-2 text-caption text-fg-tertiary" title={v.focus}>{v.click ? 'Clicks' : 'Points at'} “{v.focus}”</span>}
                    {s.overlay?.template && <span className="text-caption text-fg-tertiary">Over it: {s.overlay.template}</span>}
                  </span>
                );
              },
            },
            { key: 'headline', title: 'On screen', width: '180px', value: (s) => s.headline ?? '', render: (s) => <span className="line-clamp-2" title={s.headline?.replace(/\*/g, '')}>{s.headline?.replace(/\*/g, '') || '–'}</span> },
          ]}
          empty={
            <EmptyState
              icon={PlayIcon}
              title="No storyboard yet"
              action={
                row && (
                  <WorkflowButton workflow="storyboard" collection="videos" record={row} inputs={{ slug }}>
                    Storyboard
                  </WorkflowButton>
                )
              }
            >
              The director turns the script into scenes: the real pages and screens it talks about, pointed at and marked, with type for the rest.
            </EmptyState>
          }
        />
        {scenes.length > 0 && (
          <div className="pt-3">
            <Tip
              action={
                <ActionButton name="capture-page" inputs={uncaptured[0] ? { slug, url: uncaptured[0] } : { slug }} size="sm" variant="ghost">
                  {uncaptured[0] ? `Capture ${siteName(uncaptured[0])}` : 'Capture a page'}
                </ActionButton>
              }
            >
              {uncaptured.length > 0
                ? `${uncaptured.length === 1 ? 'A page isn’t' : `${uncaptured.length} pages aren’t`} captured yet, so ${uncaptured.length === 1 ? 'its scene shows' : 'their scenes show'} words.`
                : 'Capture a page takes a sharp picture of any public page, and Storyboard again uses it. For pages behind a sign-in, Capture screenshots is on the Media tab.'}
            </Tip>
          </div>
        )}
      </Section>
    </div>
  );
}

/** Your own recording for this video: its speech becomes the video's captions and timings. */
function Recording({ slug }: { slug: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ActionButton name="transcribe" inputs={{ slug, language: 'auto' }} variant="secondary">
        Transcribe a recording
      </ActionButton>
      <span className="text-caption text-fg-tertiary">Your own voice or talking-head file: its speech becomes timed captions (needs a whisper model; Setup shows how).</span>
    </div>
  );
}

function MediaTab({ slug }: { slug: string }) {
  const assets = useCollection('assets', { where: { video: slug }, limit: 500 });
  if (assets.error) return <Notice tone="failed">{assets.error}</Notice>;
  if (assets.loading && !assets.data) return <Skeleton className="h-32 w-full" />;
  const rows = (assets.data ?? []).filter((row) => field(row, 'kind') !== 'screenshot');
  const shots = (assets.data ?? []).filter((row) => field(row, 'kind') === 'screenshot');
  if (rows.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <EmptyState icon={PlayIcon} title={shots.length > 0 ? 'No footage or photos for this video yet' : 'No media for this video yet'} action={<ActionButton name="find-footage" inputs={{ slug }}>Find footage</ActionButton>}>
          Capture a page (below) takes pictures of real pages. Find footage fills footage and photo scenes from Pixabay and Pexels (free, once connected), each with its credit.
        </EmptyState>
        <Recording slug={slug} />
        <Shots slug={slug} shots={shots} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <Recording slug={slug} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
      {rows.map((row) => (
        <div key={row.id} className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3">
          <Thumb path={field(row, 'path')} preview={field(row, 'preview') || undefined} kind={field(row, 'kind')} />
          <span className="line-clamp-2 font-medium" title={field(row, 'title')}>
            {field(row, 'title')}
          </span>
          <span className="truncate text-caption text-fg-tertiary" title={field(row, 'credit')}>
            {field(row, 'credit')}
          </span>
          <span className="text-caption text-fg-secondary">
            {sentence(field(row, 'kind'))} · {field(row, 'license')}
          </span>
        </div>
      ))}
      </div>
      <Shots slug={slug} shots={shots} />
    </div>
  );
}

function RendersTab({ slug, aspect, poster }: { slug: string; aspect: string; poster?: string }) {
  const renders = useCollection('renders', { where: { video: slug }, limit: 200 });
  const [playing, setPlaying] = useState<RecordRow | null>(null);
  const rows = [...(renders.data ?? [])].sort((a, b) => (num(b, 'version') ?? 0) - (num(a, 'version') ?? 0));
  const current = playing ?? rows.find((r) => field(r, 'status') === 'done') ?? null;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap gap-2">
        <ActionButton name="render" inputs={{ slug, quality: 'draft' }}>
          Render draft
        </ActionButton>
        <ActionButton name="render" inputs={{ slug, quality: 'final' }}>
          Render final
        </ActionButton>
        <ActionButton name="render" inputs={{ slug, quality: 'final', aspect: aspect === '16:9' ? '9:16' : '16:9' }}>
          {aspect === '16:9' ? 'Render a 9:16 cut' : 'Render a 16:9 cut'}
        </ActionButton>
      </div>
      <Grid columns="main-aside" gap={8}>
        <Section title={current ? `v${num(current, 'version')} · ${field(current, 'aspect')} ${field(current, 'quality')}` : 'Versions'}>
          {current && field(current, 'file') ? (
            <VideoPlayer path={field(current, 'file')} aspect={field(current, 'aspect')} version={current.updatedAt} maxHeight={460} poster={field(current, 'aspect') === aspect ? poster : undefined} />
          ) : (
            <p className="text-fg-secondary">No finished render yet.</p>
          )}
        </Section>
        <Section title="Versions">
          <Table<RecordRow>
            rows={rows}
            loading={renders.loading && !renders.data}
            rowKey={(row) => row.id}
            selectedKey={current?.id ?? null}
            onRowClick={(row) => field(row, 'status') === 'done' && setPlaying(row)}
            columns={[
              { key: 'v', title: 'Version', value: (r) => num(r, 'version') ?? 0, render: (r) => `v${num(r, 'version') ?? '–'} · ${field(r, 'aspect')} ${field(r, 'quality')}` },
              { key: 'engine', title: 'Drawn by', width: '110px', value: (r) => field(r, 'engine'), render: (r) => (field(r, 'engine') === 'remotion' ? 'Remotion' : field(r, 'engine') ? 'Built-in' : '–') },
              { key: 'size', title: 'Size', width: '96px', numeric: true, value: (r) => num(r, 'size') ?? 0, render: (r) => (field(r, 'status') === 'failed' ? <StatusLabel value="failed" tone="failed" label="Failed" /> : num(r, 'size') ? formatBytes(num(r, 'size') ?? 0) : '–') },
            ]}
            empty="No renders yet."
          />
        </Section>
      </Grid>
    </div>
  );
}

function ThumbnailsTab({ slug, row }: { slug: string; row: RecordRow | undefined }) {
  const thumbs = useCollection('thumbnails', { where: { video: slug }, limit: 50 });
  const [busy, setBusy] = useState<string | null>(null);
  const rows = [...(thumbs.data ?? [])].sort((a, b) => (num(a, 'variant') ?? 0) - (num(b, 'variant') ?? 0));
  const choose = async (chosen: RecordRow) => {
    setBusy(chosen.id);
    try {
      for (const t of rows) {
        const status = t.id === chosen.id ? 'chosen' : 'draft';
        if (field(t, 'status') !== status) await upsertRecord({ collection: 'thumbnails', id: t.id, fields: { status } });
      }
      await upsertRecord({ collection: 'videos', id: slug, fields: { thumbnail: field(chosen, 'file') } });
    } finally {
      setBusy(null);
    }
  };
  const actions = (
    <div className="flex flex-wrap gap-2">
      {row && (
        <WorkflowButton workflow="package-video" collection="videos" record={row} inputs={{ slug }}>
          Titles and thumbnails
        </WorkflowButton>
      )}
      <ActionButton name="thumbnail" inputs={{ slug }}>
        Make thumbnails
      </ActionButton>
    </div>
  );
  if (thumbs.loading && !thumbs.data) return <Skeleton className="h-40 w-full" />;
  if (rows.length === 0) {
    return (
      <EmptyState icon={PlayIcon} title="No thumbnails yet" action={actions}>
        Titles and thumbnails writes the text variants; Make thumbnails renders them and scores how each reads on a phone.
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {actions}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((t) => {
          const chosen = field(t, 'status') === 'chosen';
          return (
            <div key={t.id} className={`flex min-w-0 flex-col gap-3 rounded-md border p-3 ${chosen ? 'border-border-strong bg-bg-subtle' : 'border-border'}`}>
              <img src={`${fileUrl(field(t, 'file'))}?v=${encodeURIComponent(t.updatedAt)}`} alt={field(t, 'text')} className="block w-full rounded-sm" style={{ background: 'var(--bg-muted)' }} />
              <div className="flex items-start gap-3">
                {field(t, 'preview') && (
                  <div className="flex shrink-0 flex-col gap-1">
                    <img src={`${fileUrl(field(t, 'preview'))}?v=${encodeURIComponent(t.updatedAt)}`} alt="On a phone" className="block rounded-xs" style={{ width: 96, background: 'var(--bg-muted)' }} />
                    <span className="text-caption text-fg-tertiary">On a phone</span>
                  </div>
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate font-medium" title={field(t, 'text')}>
                    {field(t, 'text')}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Score value={t.fields.score} /> <span className="text-caption text-fg-tertiary">on a phone</span>
                  </span>
                  <span className="text-caption text-fg-tertiary tabular-nums">
                    {num(t, 'words')} words · contrast {num(t, 'contrast')}:1 · text {num(t, 'sizeAtPhone')} px tall
                  </span>
                </div>
              </div>
              <div>
                {chosen ? (
                  <StatusLabel value="chosen" tone="running" label="Chosen" />
                ) : (
                  <LoadingButton size="sm" loading={busy === t.id} onClick={() => void choose(t)}>
                    Use this one
                  </LoadingButton>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MarkPublished({ release }: { release: RecordRow }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(field(release, 'url'));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await upsertRecord({ collection: 'releases', id: release.id, fields: { status: 'published', url: url.trim() } });
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Each time it opens, it starts from the release as saved.
        if (next) {
          setUrl(field(release, 'url'));
          setError(null);
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button size="sm" variant="ghost">
          {field(release, 'status') === 'published' ? 'Edit link' : 'Mark published'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full max-w-xs">
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <span className="text-label">Where it's live</span>
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" aria-label="Link" autoFocus />
          {error && <Notice tone="failed">{error}</Notice>}
          <LoadingButton type="submit" size="sm" loading={saving}>
            Save
          </LoadingButton>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function PublishTab({ slug, row }: { slug: string; row: RecordRow | undefined }) {
  const releases = useCollection('releases', { where: { video: slug }, limit: 50 });
  const files = useFiles(`videos/${slug}/publish.md`);
  const exported = useFiles(`exports/${slug}/*/CHECKLIST.md`);
  return (
    <div className="flex flex-col gap-8">
      <Section
        title="Where it goes"
        description="Export puts the video, thumbnail, captions, post text, credits and a checklist in a folder per platform. You post it."
        actions={
          <div className="flex flex-wrap gap-2">
            <ActionButton name="export" inputs={{ slug, platform: 'all' }}>
              Export
            </ActionButton>
            {(exported.data?.length ?? 0) > 0 && (
              <Button variant="ghost" onClick={() => void revealFile({ path: `exports/${slug}` }).catch(() => undefined)}>
                Open export folder
              </Button>
            )}
            {row && (
              <WorkflowButton workflow="upload-youtube" collection="videos" record={row} inputs={{ slug }}>
                Upload to YouTube
              </WorkflowButton>
            )}
          </div>
        }
      >
        <Table<RecordRow>
          rows={releases.data}
          loading={releases.loading && !releases.data}
          rowKey={(r) => r.id}
          columns={[
            { key: 'platform', title: 'Platform', width: '140px', value: (r) => field(r, 'platform'), render: (r) => PLATFORMS[field(r, 'platform')] ?? field(r, 'platform') },
            { key: 'date', title: 'Date', width: '130px', value: (r) => field(r, 'date'), render: (r) => dayLabel(r.fields.date) },
            { key: 'status', title: 'Status', width: '170px', value: (r) => field(r, 'status'), render: (r) => <ReleaseStatus value={r.fields.status} /> },
            {
              key: 'url',
              title: 'Link',
              value: (r) => field(r, 'url'),
              render: (r) =>
                field(r, 'url') ? (
                  <a href={field(r, 'url')} target="_blank" rel="noreferrer" className="block truncate underline" title={field(r, 'url')}>
                    {field(r, 'url')}
                  </a>
                ) : (
                  '–'
                ),
            },
            { key: 'mark', title: '', width: '140px', sortable: false, sticky: true, render: (r) => <MarkPublished release={r} /> },
          ]}
          empty={`No releases planned. Plan the week adds one per platform (${platformNames(row?.fields.platforms)}).`}
        />
      </Section>
      <Section
        title="Post text"
        description="Titles, descriptions, hashtags and credits, per platform. Copy each into the platform as you post."
        actions={(files.data?.length ?? 0) > 0 ? <EditFileButton path={`videos/${slug}/publish.md`} title="Edit the post text" label="Edit post text" /> : undefined}
      >
        {(files.data?.length ?? 0) > 0 ? (
          <PostKit path={`videos/${slug}/publish.md`} />
        ) : (
          <p className="text-fg-secondary">Titles and thumbnails writes it, with the credits for every clip and track.</p>
        )}
      </Section>
    </div>
  );
}

export function Workspace({ slug, onBack, initialTab = REVIEW.tab }: { slug: string; onBack: () => void; initialTab?: string }) {
  const videos = useCollection('videos', { where: { slug }, limit: 1 });
  const row = videos.data?.[0];
  const storyboard = useJsonFile<Storyboard>(`videos/${slug}/scenes.json`);
  const voice = useJsonFile<Segments>(`videos/${slug}/voice/segments.json`);
  const [tab, setTab] = useState(initialTab);
  const aspect = field(row, 'aspect') || storyboard.data?.aspect || '9:16';
  if (videos.loading && !videos.data) {
    return (
      <Page title=" ">
        <Skeleton className="h-64 w-full" />
      </Page>
    );
  }
  if (!row) {
    return (
      <Page title="Video not found">
        <Notice action={<Button onClick={onBack}>All videos</Button>}>There's no video "{slug}". It may have been deleted.</Notice>
      </Page>
    );
  }
  return (
    <Page
      title={
        <span className="flex min-w-0 flex-col gap-2">
          <Button variant="ghost" size="sm" onClick={onBack} className="w-fit">
            <ChevronLeftIcon width={14} height={14} />
            All videos
          </Button>
          <span className="line-clamp-2" title={field(row, 'title')}>
            {field(row, 'title')}
          </span>
        </span>
      }
      description={
        <span className="inline-flex flex-wrap items-center gap-3">
          <VideoStatus value={row.fields.status} />
          <span>{`${field(row, 'format') === 'long' ? 'Long' : 'Short'}, ${aspect}`}</span>
          <span>{platformNames(row.fields.platforms)}</span>
          <span>{row.fields.publishDate ? `Goes out ${dayLabel(row.fields.publishDate)}` : 'Not scheduled'}</span>
        </span>
      }
      actions={<PrimaryStep row={row} slug={slug} />}
    >
      <Stages status={row.fields.status} />
      {field(row, 'status') === 'approval' && <HookPicker slug={slug} />}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="script">Script</TabsTrigger>
          <TabsTrigger value="storyboard">Storyboard</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="renders">Renders</TabsTrigger>
          <TabsTrigger value="thumbnails">Thumbnails</TabsTrigger>
          <TabsTrigger value="publish">Publish</TabsTrigger>
        </TabsList>
        <div className="pt-6">
          <TabsContent value="overview">
            <Overview row={row} slug={slug} storyboard={storyboard.data} voice={voice.data} />
          </TabsContent>
          <TabsContent value="script">
            <ScriptTab slug={slug} row={row} />
          </TabsContent>
          <TabsContent value="storyboard">
            <StoryboardTab slug={slug} row={row} storyboard={storyboard.data} loading={storyboard.loading && !storyboard.data && !storyboard.error} voice={voice.data} />
          </TabsContent>
          <TabsContent value="media">
            <MediaTab slug={slug} />
          </TabsContent>
          <TabsContent value="renders">
            <RendersTab slug={slug} aspect={aspect} poster={field(row, 'thumbnail') || undefined} />
          </TabsContent>
          <TabsContent value="thumbnails">
            <ThumbnailsTab slug={slug} row={row} />
          </TabsContent>
          <TabsContent value="publish">
            <PublishTab slug={slug} row={row} />
          </TabsContent>
        </div>
      </Tabs>
    </Page>
  );
}

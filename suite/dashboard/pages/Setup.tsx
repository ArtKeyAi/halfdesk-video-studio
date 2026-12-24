// Setup: what this computer has for making videos, and what to add. Check tools runs once when the page opens (a
// quick, read-only look at ffmpeg, the browser, voices, whisper, the GPU and which keys are set), then each item says
// how to fix it in plain words, with the commands to copy. Services connect in the app's setup chat, never here.
import { ActionButton, Button, LoadingButton, Notice, Page, Parameters, Schedules, Section, Skeleton, Spinner, StatusDot, runAction, useSetup } from '@halfdesk/dashboard';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckList, Step, Steps, type Check } from '../components/SetupCommand';

interface Engine {
  id: string;
  title: string;
  ready: boolean;
  detail: string;
}

interface ToolsOutput {
  tools?: {
    ffmpeg?: { found?: boolean; path?: string | null; version?: string | null; captions?: boolean; whisper?: boolean; encoder?: string | null };
    ffprobe?: { found?: boolean };
    browser?: { found?: boolean; path?: string | null; name?: string | null };
  };
  voices?: { engines?: Engine[]; system?: Array<{ name?: string; culture?: string; gender?: string }>; home?: string };
  whisper?: { filter?: boolean; model?: string | null; folder?: string };
  keys?: Record<string, boolean>;
  remotion?: { installed?: boolean; version?: string | null; skills?: number };
  blockers?: string[];
  platform?: string;
  checkedAt?: string;
}

interface State {
  loading: boolean;
  error: string | null;
  output: ToolsOutput | null;
  summary: string | null;
}

const CONNECT = 'in Connect (the suite’s More menu)';
const ENCODERS: Record<string, string> = {
  h264_nvenc: 'NVIDIA (NVENC)',
  hevc_nvenc: 'NVIDIA (NVENC)',
  h264_qsv: 'Intel (Quick Sync)',
  hevc_qsv: 'Intel (Quick Sync)',
  h264_amf: 'AMD (AMF)',
  hevc_amf: 'AMD (AMF)',
  h264_videotoolbox: 'Apple (VideoToolbox)',
};

function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline">
      {children}
    </a>
  );
}

function Path({ value }: { value: string }) {
  return (
    <span className="block truncate font-mono text-mono" title={value}>
      {value}
    </span>
  );
}

/** Every item of the checklist, from Check tools' output. */
function buildChecks(out: ToolsOutput): { needed: Check[]; better: Check[] } {
  const platform = out.platform ?? 'win32';
  const windows = platform === 'win32';
  const mac = platform === 'darwin';
  const sep = windows ? '\\' : '/';
  const join = (...parts: string[]) => parts.filter(Boolean).join(sep);
  const ffmpeg = out.tools?.ffmpeg ?? {};
  const ffprobe = out.tools?.ffprobe ?? {};
  const browser = out.tools?.browser ?? {};
  const engines = out.voices?.engines ?? [];
  const engine = (id: string) => engines.find((e) => e.id === id);
  const home = out.voices?.home ?? '';
  const whisper = out.whisper ?? {};
  const keys = out.keys ?? {};
  const exe = windows ? '.exe' : '';

  const installFfmpeg = (
    <Steps>
      {windows ? (
        <Step command="winget install --id Gyan.FFmpeg -e" label="the ffmpeg install command">
          In a terminal, install the full build of ffmpeg with winget. Then restart Halfdesk, so it finds ffmpeg.
        </Step>
      ) : mac ? (
        <Step command="brew install ffmpeg" label="the ffmpeg install command">
          In Terminal, install ffmpeg with Homebrew. Then restart Halfdesk, so it finds ffmpeg.
        </Step>
      ) : (
        <Step command="sudo apt install ffmpeg" label="the ffmpeg install command">
          Install ffmpeg with your system’s package manager. Then restart Halfdesk, so it finds ffmpeg.
        </Step>
      )}
      <Step>Already installed somewhere else? Set the folder that holds ffmpeg and ffprobe as the ffmpeg location {CONNECT}.</Step>
    </Steps>
  );

  // Needed: ffmpeg (with ffprobe), the browser, and a voice that works.
  const needed: Check[] = [];
  if (!ffmpeg.found) {
    needed.push({ id: 'ffmpeg', tone: 'failed', title: 'ffmpeg', status: 'Missing', detail: 'Every render, voice timing and caption uses it.', fix: installFfmpeg });
  } else if (!ffprobe.found) {
    needed.push({
      id: 'ffmpeg',
      tone: 'failed',
      title: 'ffmpeg',
      status: 'ffprobe missing',
      detail: (
        <>
          <span>ffmpeg {ffmpeg.version ?? ''} is here, but ffprobe, which measures clips, isn’t next to it. The full build has both.</span>
          {ffmpeg.path && <Path value={ffmpeg.path} />}
        </>
      ),
      fix: installFfmpeg,
    });
  } else {
    needed.push({
      id: 'ffmpeg',
      tone: 'running',
      title: 'ffmpeg',
      status: 'Ready',
      detail: (
        <>
          <span>Version {ffmpeg.version ?? 'unknown'}, with ffprobe.</span>
          {ffmpeg.path && <Path value={ffmpeg.path} />}
        </>
      ),
    });
  }
  needed.push(
    browser.found
      ? {
          id: 'browser',
          tone: 'running',
          title: 'Browser for motion graphics',
          status: 'Ready',
          detail: (
            <>
              <span>{browser.name ?? 'A Chromium browser'} draws the motion graphics and thumbnails, out of sight.</span>
              {browser.path && <Path value={browser.path} />}
            </>
          ),
        }
      : {
          id: 'browser',
          tone: 'failed',
          title: 'Browser for motion graphics',
          status: 'Missing',
          detail: 'Motion graphics and thumbnails are drawn in Microsoft Edge, Google Chrome or Brave.',
          fix: (
            <Steps>
              <Step>
                Install <Link href="https://www.microsoft.com/edge">Microsoft Edge</Link>, <Link href="https://www.google.com/chrome/">Google Chrome</Link> or <Link href="https://brave.com/download/">Brave</Link>, then choose Check again.
              </Step>
            </Steps>
          ),
        },
  );
  const best = engines.find((e) => e.ready);
  const system = engine('system');
  const systemVoices = (out.voices?.system ?? []).flatMap((v) => (v.name ? [v.name] : []));
  needed.push(
    best
      ? {
          id: 'voice',
          tone: 'running',
          title: 'A voice for your scripts',
          status: 'Ready',
          detail:
            systemVoices.length > 0 ? (
              <span className="line-clamp-2" title={systemVoices.join(', ')}>
                {best.title} by default. {system?.title ?? 'System voices'} here: {systemVoices.slice(0, 4).join(', ')}
                {systemVoices.length > 4 ? `, and ${systemVoices.length - 4} more` : ''}. Choose one in Brand kit.
              </span>
            ) : (
              `${best.title} by default. Choose another in Brand kit.`
            ),
        }
      : {
          id: 'voice',
          tone: 'failed',
          title: 'A voice for your scripts',
          status: 'Missing',
          detail: system?.detail ?? 'No voice engine works on this computer yet.',
          fix: (
            <Steps>
              {!windows && !mac ? (
                <Step command="sudo apt install espeak-ng" label="the espeak-ng install command">
                  Install espeak-ng for a basic voice that works at once, or add Kokoro below for a natural one.
                </Step>
              ) : (
                <Step>Add Kokoro below for a natural voice, or set up a local voice server.</Step>
              )}
            </Steps>
          ),
        },
  );

  // Makes it better: Remotion, the GPU, captions, natural voices, transcription.
  const better: Check[] = [];
  const remotion = out.remotion ?? {};
  better.push(
    remotion.installed
      ? {
          id: 'remotion',
          tone: (remotion.skills ?? 0) > 0 ? 'running' : 'waiting',
          title: 'Remotion',
          status: (remotion.skills ?? 0) > 0 ? 'Ready' : 'Skills missing',
          detail: `Remotion ${remotion.version ?? ''} draws the editorial look, and the animator writes scenes of its own with ${remotion.skills ?? 0} of Remotion’s skills.`,
          fix: (remotion.skills ?? 0) > 0 ? undefined : <ActionButton name="setup-remotion">Get the skills</ActionButton>,
        }
      : {
          id: 'remotion',
          tone: 'waiting',
          title: 'Remotion',
          status: 'Recommended',
          detail: 'Draws the editorial look in full: pictures that travel, drawn marks, and scenes animated by hand with Remotion’s own skills. Without it, a simpler built-in engine draws.',
          fix: (
            <Steps>
              <Step>
                Remotion is free for people and companies of up to three. Larger companies need <Link href="https://www.remotion.dev/license">its licence</Link>.
              </Step>
              <Step>
                It needs Node.js (the LTS version from <Link href="https://nodejs.org">nodejs.org</Link>). The install takes a few minutes and stays in this studio’s folder.
              </Step>
              <div>
                <ActionButton name="setup-remotion">Install Remotion</ActionButton>
              </div>
            </Steps>
          ),
        },
  );
  if (ffmpeg.found) {
    const encoder = ffmpeg.encoder ?? 'libx264';
    const gpu = encoder !== 'libx264';
    better.push({
      id: 'gpu',
      tone: gpu ? 'running' : 'idle',
      title: 'Faster renders on the graphics card',
      status: gpu ? 'In use' : 'Using the CPU',
      detail: gpu
        ? `Renders encode on ${ENCODERS[encoder] ?? encoder}.`
        : 'Renders work on the CPU, just slower. The studio uses NVENC (NVIDIA), Quick Sync (Intel) or AMF (AMD) whenever one works here, and checks again with each render.',
    });
    better.push(
      ffmpeg.captions
        ? { id: 'captions', tone: 'running', title: 'Burned-in captions', status: 'Ready', detail: 'This ffmpeg can draw captions onto the video.' }
        : {
            id: 'captions',
            tone: 'idle',
            title: 'Burned-in captions',
            status: 'Not in this build',
            detail: 'This ffmpeg build can’t draw captions (it has no libass). Videos still get caption files to upload.',
            fix: installFfmpeg,
          },
    );
  }
  const kokoro = engine('kokoro');
  better.push(
    kokoro?.ready
      ? {
          id: 'kokoro',
          tone: 'running',
          title: 'Natural voices (Kokoro)',
          status: 'Ready',
          detail: (
            <>
              <span>Kokoro speaks on this computer, free and offline.</span>
              <Path value={kokoro.detail} />
            </>
          ),
        }
      : {
          id: 'kokoro',
          tone: 'idle',
          title: 'Natural voices (Kokoro)',
          status: 'Optional',
          detail: `${kokoro?.detail ?? 'Not installed'}. Kokoro sounds close to a person, runs offline and costs nothing. It takes two downloads.`,
          fix: (
            <Steps>
              <Step>
                Download sherpa-onnx {windows ? 'for Windows (the x64 build)' : 'for your system'} from its <Link href="https://github.com/k2-fsa/sherpa-onnx/releases">releases page</Link>.
              </Step>
              <Step>
                From the same project’s <Link href="https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models">tts-models release</Link>, download a Kokoro model: kokoro-multi-lang for many languages, or kokoro-en for English only.
              </Step>
              {home && (
                <Step command={join(home, 'kokoro') + sep} label="the Kokoro folder">
                  Unpack the model’s folder into this folder (create it if it isn’t there):
                </Step>
              )}
              {home ? (
                <Step command={home} label="the voices folder">
                  Put sherpa-onnx-offline-tts{exe} on your PATH, or in this folder. Then choose Check again, and pick Kokoro in Brand kit.
                </Step>
              ) : (
                <Step>Put sherpa-onnx-offline-tts{exe} on your PATH, then choose Check again.</Step>
              )}
            </Steps>
          ),
        },
  );
  const piper = engine('piper');
  better.push(
    piper?.ready
      ? { id: 'piper', tone: 'running', title: 'Piper voices', status: 'Ready', detail: `Piper is ready with ${piper.detail}.` }
      : {
          id: 'piper',
          tone: 'idle',
          title: 'Piper voices',
          status: 'Optional',
          detail: `${piper?.detail ?? 'Not installed'}. Piper is lighter and faster than Kokoro, a little less natural.`,
          fix: home ? (
            <Steps>
              <Step command={join(home, 'piper') + sep} label="the Piper folder">
                Download Piper{windows ? ' for Windows' : ''} and a voice (an .onnx file with its .onnx.json) into this folder:
              </Step>
            </Steps>
          ) : undefined,
        },
  );
  const server = engine('server');
  better.push(
    server?.ready
      ? { id: 'server', tone: 'running', title: 'Local voice server', status: 'Ready', detail: <Path value={server.detail} /> }
      : {
          id: 'server',
          tone: 'idle',
          title: 'Local voice server',
          status: keys.TTS_SERVER_URL ? 'Not answering' : 'Optional',
          detail: keys.TTS_SERVER_URL
            ? `${server?.detail ?? 'The server doesn’t answer'}. Start it, then choose Check again.`
            : 'If you already run an OpenAI-compatible speech server, such as Kokoro-FastAPI, the studio can use it.',
          fix: keys.TTS_SERVER_URL ? undefined : (
            <Steps>
              <Step command="http://127.0.0.1:8880/v1" label="an example server address">
                Set its address as the local voice server {CONNECT}, such as Kokoro-FastAPI’s:
              </Step>
            </Steps>
          ),
        },
  );
  const whisperReady = Boolean(whisper.filter && whisper.model);
  better.push(
    whisperReady
      ? { id: 'whisper', tone: 'running', title: 'Transcription (whisper)', status: 'Ready', detail: `Transcribes with ${whisper.model}.` }
      : !whisper.filter
        ? {
            id: 'whisper',
            tone: 'idle',
            title: 'Transcription (whisper)',
            status: 'Not in this build',
            detail: 'This ffmpeg has no whisper filter, so it can’t caption your own footage. A recent full build (ffmpeg 8 or later) has it. Voiceovers don’t need it: they already have exact timings.',
            fix: ffmpeg.found ? installFfmpeg : undefined,
          }
        : {
            id: 'whisper',
            tone: 'idle',
            title: 'Transcription (whisper)',
            status: 'No model',
            detail: 'Only for captions on your own footage or a long video’s shorts. Voiceovers don’t need it: they already have exact timings.',
            fix: (
              <Steps>
                <Step>
                  Download ggml-base.en.bin (English) or ggml-base.bin (any language) from <Link href="https://huggingface.co/ggerganov/whisper.cpp">huggingface.co/ggerganov/whisper.cpp</Link>.
                </Step>
                {whisper.folder && (
                  <Step command={whisper.folder} label="the whisper folder">
                    Put it in this folder (create it if it isn’t there), then choose Check again:
                  </Step>
                )}
              </Steps>
            ),
          },
  );

  return { needed, better };
}

/** The services the features use. `env`: a key Check tools can see, for one connected with a key. */
const SERVICES: Array<{ id: string; title: string; what: string; env?: string }> = [
  { id: 'pixabay', title: 'Pixabay', what: 'Free stock footage and photos for your scenes.', env: 'PIXABAY_API_KEY' },
  { id: 'pexels', title: 'Pexels', what: 'More free stock footage and photos.', env: 'PEXELS_API_KEY' },
  { id: 'elevenlabs', title: 'ElevenLabs', what: 'Reads your scripts whenever it’s connected, paid per character. Each use asks you to approve its cost first. Pick the voice in Brand kit.' },
  { id: 'images', title: 'Images API', what: 'AI images, paid per image. Each image asks you to approve its cost first.' },
];

/** Whether each service is connected, from the app's setup (and Check tools' keys), with Connect opening the setup chat. */
function ServiceChecks({ keys }: { keys: Record<string, boolean> }) {
  const setup = useSetup();
  if (setup.loading && !setup.data) return <Rows count={SERVICES.length} />;
  // The setup knows a service is connected when a picked feature wants it and it isn't left to do.
  const left = new Set((setup.data?.left ?? []).flatMap((item) => (item.service ? [item.service] : [])));
  const wanted = new Set((setup.data?.features ?? []).filter((feature) => feature.on).flatMap((feature) => feature.services));
  const checks: Check[] = SERVICES.map((service) => {
    const connected = Boolean(service.env && keys[service.env]) || (wanted.has(service.id) && !left.has(service.id));
    return {
      id: service.id,
      tone: connected ? 'running' : 'idle',
      title: service.title,
      status: connected ? 'Connected' : left.has(service.id) ? 'Not connected' : 'Optional',
      detail: (
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span>{service.what}</span>
          {!connected && (
            <Button size="sm" variant="ghost" className="-ml-2" onClick={() => void setup.open(`service:${service.id}`).catch(() => undefined)}>
              Connect
            </Button>
          )}
        </div>
      ),
    };
  });
  return <CheckList checks={checks} />;
}

function Rows({ count }: { count: number }) {
  return (
    <div className="divide-y divide-border rounded-md border border-border">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-2" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3.5 w-72" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Setup() {
  const [state, setState] = useState<State>({ loading: true, error: null, output: null, summary: null });

  const check = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const result = await runAction('check-tools');
      if (result.kind !== 'quick') {
        setState((s) => ({ ...s, loading: false, error: 'The check ran as a tracked run instead of answering here. Its result is in Activity.' }));
        return;
      }
      const output = result.output && typeof result.output === 'object' ? (result.output as ToolsOutput) : null;
      setState({
        loading: false,
        error: result.ok ? null : (result.error ?? result.summary ?? 'The check stopped before it finished.'),
        output: output && output.tools ? output : null,
        summary: result.summary,
      });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : String(e) }));
    }
  }, []);

  // One check when the page opens; Check again runs it again.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void check();
  }, [check]);

  const groups = state.output ? buildChecks(state.output) : null;
  const blockers = groups ? groups.needed.filter((c) => c.tone === 'failed').length : 0;
  const checkedAt = state.output?.checkedAt ? new Date(state.output.checkedAt) : null;

  return (
    <Page
      title="Setup"
      description="What this computer has for making videos, and what to add. Each item says how, in a few steps."
      actions={
        <LoadingButton variant="primary" loading={state.loading} onClick={() => void check()}>
          Check again
        </LoadingButton>
      }
    >
      <div className="flex min-w-0 items-center gap-3 rounded-md border border-border px-4 py-3">
        {state.loading && !groups ? (
          <>
            <Spinner label="Checking" />
            <span className="text-fg-secondary">Looking at ffmpeg, the browser, voices and keys on this computer…</span>
          </>
        ) : groups ? (
          <>
            <StatusDot tone={blockers > 0 ? 'failed' : 'running'} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{blockers > 0 ? `${blockers === 1 ? 'One thing' : `${blockers} things`} to add before your first video` : 'Ready to make videos'}</span>
              {state.summary && (
                <span className="truncate text-caption text-fg-secondary" title={state.summary}>
                  {state.summary}
                </span>
              )}
            </div>
            <span className="shrink-0 text-caption text-fg-tertiary tabular-nums">
              {state.loading ? 'Checking…' : checkedAt ? `Checked ${checkedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
            </span>
          </>
        ) : (
          <>
            <StatusDot tone="failed" />
            <span className="text-fg-secondary">The check didn’t finish, so nothing is known about this computer yet.</span>
          </>
        )}
      </div>
      {state.error && <Notice tone="failed">{state.error}</Notice>}

      <Section title="Needed to make videos" description="Without these, renders can’t run.">
        {groups ? <CheckList checks={groups.needed} /> : state.loading ? <Rows count={3} /> : <p className="text-fg-secondary">Choose Check again to look at this computer.</p>}
      </Section>
      <Section title="Makes it better" description="Optional: the full editorial look, faster renders, natural voices and transcription.">
        {groups ? <CheckList checks={groups.better} /> : state.loading ? <Rows count={5} /> : null}
      </Section>
      <Section title="Services" description="All optional. Connect opens the app’s setup, where keys stay in your keychain.">
        <ServiceChecks keys={state.output?.keys ?? {}} />
      </Section>

      <Section title="Preferences" description="How the scripts sound and how long a short runs. Saving updates the studio’s instructions.">
        <div className="w-full max-w-[640px]">
          <Parameters />
        </div>
      </Section>
      <Section title="Schedules" description="Workflows and actions that run on a timetable, with the window closed. Only you switch one on.">
        <Schedules />
      </Section>
    </Page>
  );
}


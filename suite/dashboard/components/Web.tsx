// The web and the person's browser, as helpers: a quiet tip with its button, a video's research, and the pages it
// captured as pictures (each with its link and when it was taken). Nothing here needs the browser to be connected.
import { DocumentView, fileUrl, openFile, Section, WorkflowButton, type RecordRow } from '@halfdesk/dashboard';
import { useState, type ReactNode } from 'react';
import { field, momentLabel, siteName } from './format';

/** A use-case hint with its button: quiet text, never a blocker. */
export function Tip({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-caption text-fg-tertiary" style={{ maxWidth: 560 }}>
        {children}
      </span>
      {action}
    </div>
  );
}

/** The video's research.md (facts with their links), with the verbs that add to it. */
export function Research({ slug, has }: { slug: string; has: boolean }) {
  return (
    <Section
      title="Research"
      actions={
        <WorkflowButton workflow="research-topic" inputs={{ slug }} size="sm">
          {has ? 'Research more' : 'Research a topic'}
        </WorkflowButton>
      }
    >
      <div className="flex flex-col gap-3">
        {has ? (
          <DocumentView path={`videos/${slug}/research.md`} />
        ) : (
          <p className="text-fg-secondary">Research a topic looks up facts and sources on the web, each with its link, for the script to use. Make video does it first by itself.</p>
        )}
        <Tip
          action={
            <WorkflowButton workflow="research-browser" inputs={{ slug }} size="sm" variant="ghost">
              Research in your browser
            </WorkflowButton>
          }
        >
          Want your own channel's numbers? Research in your browser reads YouTube Studio (read only).
        </Tip>
      </div>
    </Section>
  );
}

/** One captured page: the picture (opens the file), what it shows, its link and when it was taken. */
function Shot({ row }: { row: RecordRow }) {
  const [error, setError] = useState<string | null>(null);
  const path = field(row, 'path');
  const url = field(row, 'creditUrl');
  const site = field(row, 'credit') || siteName(url);
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3">
      <button
        type="button"
        onClick={() => void openFile({ path }).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))}
        className="block w-full cursor-pointer overflow-hidden rounded-sm"
        style={{ aspectRatio: '16 / 10', background: 'var(--bg-muted)' }}
        title="Open the picture"
      >
        {path && <img src={`${fileUrl(path)}?v=${encodeURIComponent(row.updatedAt)}`} alt={field(row, 'title') || site} loading="lazy" className="block h-full w-full object-cover" style={{ objectPosition: 'top' }} />}
      </button>
      <span className="line-clamp-2 font-medium" title={field(row, 'title')}>
        {field(row, 'title') || site}
      </span>
      {/^https?:\/\//i.test(url) ? (
        <a href={url} target="_blank" rel="noreferrer" className="truncate text-caption underline" title={url}>
          {site}
        </a>
      ) : (
        <span className="truncate text-caption text-fg-tertiary">{site || 'No link'}</span>
      )}
      <span className="text-caption text-fg-tertiary">Captured {momentLabel(row.fields.capturedAt ?? row.updatedAt)}</span>
      {error && <span className="text-caption text-fg-secondary">{error}</span>}
    </div>
  );
}

/** The pages captured for a video, with Capture screenshots. */
export function Shots({ slug, shots }: { slug: string; shots: RecordRow[] }) {
  return (
    <Section
      title="Screenshots"
      description="Pages captured as pictures for this video, each with its link and when it was taken."
      actions={
        <WorkflowButton workflow="capture-screenshots" inputs={{ slug }} size="sm">
          Capture screenshots
        </WorkflowButton>
      }
    >
      {shots.length === 0 ? (
        <p className="text-fg-secondary">No screenshots yet. Capture screenshots saves a site or product page as a picture for this video, for b-roll or a walkthrough, with its link (uses your browser).</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {shots.map((row) => (
            <Shot key={row.id} row={row} />
          ))}
        </div>
      )}
    </Section>
  );
}

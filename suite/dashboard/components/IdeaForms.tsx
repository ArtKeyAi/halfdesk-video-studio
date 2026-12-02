// Adding or changing one idea or one series by hand, without an agent, and the series' names for the pages that show
// a series by its slug.
import {
  Field,
  Input,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  upsertRecord,
  useCollection,
  type RecordRow,
} from '@halfdesk/dashboard';
import { useMemo, useState } from 'react';
import { field, humanize, ideaScore, platformList, sentence, slugify, uniqueSlug } from './format';
import { DialogShell, errorText, FormShell, PlatformPicker } from './Forms';

/** The series' titles by slug, live. */
export function useSeriesNames() {
  const series = useCollection('series', { limit: 1000 });
  return useMemo(() => new Map((series.data ?? []).map((row) => [row.id, field(row, 'title') || humanize(row.id)])), [series.data]);
}

/** A series' title for its slug; a series that's gone reads as words, never as a slug. */
export const seriesName = (names: Map<string, string>, slug: string) => (slug ? (names.get(slug) ?? humanize(slug)) : '');

const IDEA_STATUS = ['new', 'planned', 'in production', 'done', 'dropped'] as const;
const SERIES_STATUS = ['active', 'paused', 'ended'] as const;
const CADENCES = ['daily', 'twice a week', 'weekly', 'every two weeks', 'monthly'] as const;
const NO_SERIES = '__none__';

function Choice<T extends string>({ id, value, options, onChange, label }: { id: string; value: T; options: readonly T[]; onChange: (value: T) => void; label?: (value: T) => string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {label ? label(option) : sentence(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function IdeaForm({ row, onDone }: { row: RecordRow | null; onDone: () => void }) {
  const ideas = useCollection('ideas', { limit: 1000 });
  const videos = useCollection('videos', { limit: 1000 });
  const series = useCollection('series', { limit: 1000 });
  const names = useSeriesNames();
  const shownScore = ideaScore(row?.fields.score);
  const [title, setTitle] = useState(field(row, 'title'));
  const [hook, setHook] = useState(field(row, 'hook'));
  const [angle, setAngle] = useState(field(row, 'angle'));
  const [format, setFormat] = useState<'short' | 'long'>(field(row, 'format') === 'long' ? 'long' : 'short');
  const [seriesSlug, setSeriesSlug] = useState(field(row, 'series') || NO_SERIES);
  const [pillar, setPillar] = useState(field(row, 'pillar'));
  const [score, setScore] = useState(shownScore === null ? '' : String(shownScore));
  const [status, setStatus] = useState<(typeof IDEA_STATUS)[number]>((IDEA_STATUS as readonly string[]).includes(field(row, 'status')) ? (field(row, 'status') as (typeof IDEA_STATUS)[number]) : 'new');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const scoreValue = score.trim() === '' ? null : Number(score);
  const scoreBad = scoreValue !== null && (!Number.isFinite(scoreValue) || scoreValue < 10 || scoreValue > 100);
  // New slugs must not reuse a taken one, so saving waits until the lists are in.
  const loading = !ideas.data || !videos.data;
  // The series list, plus the idea's own series if it's no longer there.
  const seriesOptions = [NO_SERIES, ...(series.data ?? []).map((r) => r.id)];
  if (seriesSlug !== NO_SERIES && !seriesOptions.includes(seriesSlug)) seriesOptions.push(seriesSlug);

  const submit = async () => {
    setTried(true);
    if (!title.trim() || scoreBad || loading) return;
    setSaving(true);
    setError(null);
    try {
      const id = row?.id ?? uniqueSlug(slugify(title), [...(ideas.data ?? []).map((r) => r.id), ...(videos.data ?? []).map((r) => r.id)]);
      const fields: Record<string, string | number> = {
        slug: id,
        title: title.trim(),
        hook: hook.trim(),
        angle: angle.trim(),
        format,
        series: seriesSlug === NO_SERIES ? '' : seriesSlug,
        pillar: pillar.trim(),
        status: row ? status : 'new',
      };
      // An untouched score keeps the row's own value, whichever scale it was written on.
      if (scoreValue !== null && scoreValue !== shownScore) fields.score = Math.round(scoreValue);
      await upsertRecord({ collection: 'ideas', id, fields });
      onDone();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  };

  return (
    <FormShell
      title={row ? 'Edit idea' : 'New idea'}
      description={row ? 'Change the idea by hand. Make video uses what it says.' : 'Add an idea of your own. It joins the list with status new, ready for Make video.'}
      submitLabel={row ? 'Save idea' : 'Add idea'}
      saving={saving || loading}
      error={error}
      onSubmit={() => void submit()}
    >
      <Field id="idea-title" label="Idea" error={tried && !title.trim() ? 'Give the idea a title, such as "Why your cold brew tastes bitter".' : null}>
        <Input id="idea-title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="Why your cold brew tastes bitter" />
      </Field>
      <Field id="idea-hook" label="Hook" aside="Optional" hint="The first line people hear.">
        <Input id="idea-hook" value={hook} onChange={(e) => setHook(e.target.value)} />
      </Field>
      <Field id="idea-angle" label="Angle" aside="Optional" hint="What makes this take yours: a test, a story, your own numbers.">
        <Textarea id="idea-angle" rows={2} value={angle} onChange={(e) => setAngle(e.target.value)} />
      </Field>
      <Field id="idea-format" label="Format">
        <Segmented
          aria-label="Format"
          value={format}
          onValueChange={setFormat}
          options={[
            { value: 'short', label: 'Short, 9:16' },
            { value: 'long', label: 'Long, 16:9' },
          ]}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="idea-series" label="Series" aside="Optional">
          <Choice id="idea-series" value={seriesSlug} options={seriesOptions} onChange={setSeriesSlug} label={(slug) => (slug === NO_SERIES ? 'No series' : seriesName(names, slug))} />
        </Field>
        <Field id="idea-pillar" label="Pillar" aside="Optional">
          <Input id="idea-pillar" value={pillar} onChange={(e) => setPillar(e.target.value)} placeholder="Brew basics" />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="idea-score" label="Score" aside="Optional" hint="10 to 100: how strong it is." error={tried && scoreBad ? 'A score is a number from 10 to 100.' : null}>
          <Input id="idea-score" inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value)} />
        </Field>
        {row && (
          <Field id="idea-status" label="Status">
            <Choice id="idea-status" value={status} options={IDEA_STATUS} onChange={setStatus} />
          </Field>
        )}
      </div>
    </FormShell>
  );
}

/** Adds an idea (no row) or changes one. */
export function IdeaDialog({ open, onOpenChange, row }: { open: boolean; onOpenChange: (open: boolean) => void; row: RecordRow | null }) {
  return (
    <DialogShell open={open} onOpenChange={onOpenChange} wide>
      <IdeaForm row={row} onDone={() => onOpenChange(false)} />
    </DialogShell>
  );
}

function SeriesForm({ row, onDone }: { row: RecordRow | null; onDone: () => void }) {
  const series = useCollection('series', { limit: 1000 });
  const [title, setTitle] = useState(field(row, 'title'));
  const [description, setDescription] = useState(field(row, 'description'));
  const [format, setFormat] = useState<'short' | 'long' | 'mixed'>((['short', 'long', 'mixed'] as const).find((f) => f === field(row, 'format')) ?? 'short');
  const [cadence, setCadence] = useState<(typeof CADENCES)[number]>(CADENCES.find((c) => c === field(row, 'cadence')) ?? 'weekly');
  const [platforms, setPlatforms] = useState<string[]>(row ? platformList(row.fields.platforms) : ['shorts', 'tiktok', 'reels']);
  const [status, setStatus] = useState<(typeof SERIES_STATUS)[number]>(SERIES_STATUS.find((s) => s === field(row, 'status')) ?? 'active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const submit = async () => {
    setTried(true);
    if (!title.trim() || !series.data) return;
    setSaving(true);
    setError(null);
    try {
      const id = row?.id ?? uniqueSlug(slugify(title), series.data.map((r) => r.id));
      await upsertRecord({
        collection: 'series',
        id,
        fields: { slug: id, title: title.trim(), description: description.trim(), format, cadence, platforms: platforms.join(', '), status: row ? status : 'active' },
      });
      onDone();
    } catch (e) {
      setError(errorText(e));
      setSaving(false);
    }
  };

  return (
    <FormShell
      title={row ? 'Edit series' : 'New series'}
      description={row ? 'Change the series by hand. Plan episodes follows its format and cadence.' : 'A recurring show with its own cadence. Plan episodes then fills it with ideas.'}
      submitLabel={row ? 'Save series' : 'Add series'}
      saving={saving || !series.data}
      error={error}
      onSubmit={() => void submit()}
    >
      <Field id="series-title" label="Series" error={tried && !title.trim() ? 'Give the series a name, such as "Brew basics".' : null}>
        <Input id="series-title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder="Brew basics" />
      </Field>
      <Field id="series-description" label="What it is" aside="Optional">
        <Textarea id="series-description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="One variable at a time: grind, ratio, water, time." />
      </Field>
      <Field id="series-format" label="Format">
        <Segmented
          aria-label="Format"
          value={format}
          onValueChange={setFormat}
          options={[
            { value: 'short', label: 'Shorts' },
            { value: 'long', label: 'Long videos' },
            { value: 'mixed', label: 'Both' },
          ]}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="series-cadence" label="Cadence">
          <Choice id="series-cadence" value={cadence} options={CADENCES} onChange={setCadence} />
        </Field>
        {row && (
          <Field id="series-status" label="Status">
            <Choice id="series-status" value={status} options={SERIES_STATUS} onChange={setStatus} />
          </Field>
        )}
      </div>
      <Field id="series-platforms" label="Where it goes">
        <PlatformPicker id="series-platforms" value={platforms} onChange={setPlatforms} />
      </Field>
    </FormShell>
  );
}

/** Adds a series (no row) or changes one. */
export function SeriesDialog({ open, onOpenChange, row }: { open: boolean; onOpenChange: (open: boolean) => void; row: RecordRow | null }) {
  return (
    <DialogShell open={open} onOpenChange={onOpenChange} wide>
      <SeriesForm row={row} onDone={() => onOpenChange(false)} />
    </DialogShell>
  );
}

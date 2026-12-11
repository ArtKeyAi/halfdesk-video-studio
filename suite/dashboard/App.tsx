import {
  ActivityIcon,
  CalendarIcon,
  FolderIcon,
  HomeIcon,
  LayersIcon,
  LightbulbIcon,
  Pages,
  PenIcon,
  PlayIcon,
  RunPanel,
  SettingsIcon,
  StatusDot,
  useActiveRuns,
} from '@halfdesk/dashboard';
import { StudioProvider } from './components/studio';
import { useWaiting } from './components/Waiting';
import { Activity } from './pages/Activity';
import { BrandKit } from './pages/BrandKit';
import { Calendar } from './pages/Calendar';
import { Ideas } from './pages/Ideas';
import { Media } from './pages/Media';
import { Renders } from './pages/Renders';
import { Setup } from './pages/Setup';
import { Studio } from './pages/Studio';
import { Videos } from './pages/Videos';

export default function App() {
  // The waiting dot sits where the decision is: an upload on Videos, a cost on the studio.
  const upload = useWaiting(['publish', 'delete']);
  const cost = useWaiting(['money']);
  const rendering = (useActiveRuns().data ?? []).some((run) => run.status === 'running' && (run.action?.name === 'render' || run.action?.name === 'sample-short'));
  return (
    <StudioProvider>
      <Pages
        layout="sidebar"
        header={{ title: 'Video Studio' }}
        pages={[
          { id: 'studio', title: 'Studio', icon: <HomeIcon />, content: <Studio />, badge: cost ? <StatusDot tone="waiting" /> : undefined },
          { id: 'ideas', title: 'Ideas', icon: <LightbulbIcon />, content: <Ideas /> },
          { id: 'calendar', title: 'Calendar', icon: <CalendarIcon />, content: <Calendar /> },
          { id: 'videos', title: 'Videos', icon: <LayersIcon />, content: <Videos />, badge: upload ? <StatusDot tone="waiting" /> : undefined },
          { id: 'media', title: 'Media', icon: <FolderIcon />, content: <Media /> },
          { id: 'renders', title: 'Renders', icon: <PlayIcon />, content: <Renders />, badge: rendering ? <StatusDot tone="running" pulse /> : undefined },
          { id: 'brand', title: 'Brand kit', icon: <PenIcon />, content: <BrandKit /> },
          { id: 'setup', title: 'Setup', icon: <SettingsIcon />, group: 'secondary', content: <Setup /> },
          { id: 'activity', title: 'Activity', icon: <ActivityIcon />, group: 'secondary', content: <Activity /> },
        ]}
      />
      <RunPanel
        labels={{
          strategist: 'Planning',
          researcher: 'Researching',
          'add-screenshot': 'Saving a screenshot',
          scriptwriter: 'Writing the script',
          director: 'Storyboarding',
          packager: 'Titles and thumbnails',
          voiceover: 'Voicing',
          'find-footage': 'Finding footage',
          'find-music': 'Finding music',
          render: 'Rendering',
          thumbnail: 'Making thumbnails',
          'check-script': 'Checking the script',
        }}
        outputs={{ videos: 'video' }}
      />
    </StudioProvider>
  );
}

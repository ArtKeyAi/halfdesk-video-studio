// The studio's shared state: which video is open in the Videos workspace, so any page can open one.
import { usePages } from '@dashagent/dashboard';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface StudioState {
  video: string | null;
  setVideo: (slug: string | null) => void;
}

/** For reviewing screenshots only: a video (and its tab) to open on load. Always null in the suite. */
export const REVIEW: { video: string | null; tab: string } = { video: null, tab: 'overview' };

const StudioContext = createContext<StudioState>({ video: null, setVideo: () => undefined });

export function StudioProvider({ children }: { children: ReactNode }) {
  const [video, setVideo] = useState<string | null>(REVIEW.video);
  const value = useMemo(() => ({ video, setVideo }), [video]);
  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  return useContext(StudioContext);
}

/** Opens a video's workspace on the Videos page, from any page. */
export function useOpenVideo() {
  const { go } = usePages();
  const { setVideo } = useStudio();
  return useCallback(
    (slug: string) => {
      setVideo(slug);
      go('videos');
    },
    [go, setVideo],
  );
}

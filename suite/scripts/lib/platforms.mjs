// What each platform wants, for the export and its posting checklist. Limits change: the checklist says to confirm
// them in the platform's upload screen.
export const PLATFORMS = {
  youtube: {
    name: 'YouTube',
    aspect: '16:9',
    titleMax: 100,
    descriptionMax: 5000,
    checklist: [
      'Upload the video file; set the title (up to 100 characters) and the description.',
      'Upload thumbnail.jpg (1280×720, under 2 MB).',
      'Upload captions.srt under Subtitles, so the captions are searchable and editable.',
      'Chapters: paste the timestamps into the description (the first at 00:00, at least three, each 10 s or longer).',
      'Add the end screen elements over the last 5 to 20 seconds.',
      'Set the audience (made for kids or not), the visibility and, if you like, a publish time.',
      'Disclose altered or synthetic content if the video has any (YouTube asks on upload).',
    ],
  },
  shorts: {
    name: 'YouTube Shorts',
    aspect: '9:16',
    titleMax: 100,
    descriptionMax: 5000,
    checklist: [
      'Upload the 9:16 video from the YouTube app or Studio; Shorts are vertical and up to three minutes.',
      'Write the title (up to 100 characters); add #Shorts only if you like, it is optional.',
      'Captions are burned in; upload captions.srt too if your audience reads them.',
      'Pick the cover frame in the app.',
    ],
  },
  tiktok: {
    name: 'TikTok',
    aspect: '9:16',
    titleMax: null,
    descriptionMax: 2200,
    checklist: [
      'Upload the 9:16 video; keep text away from the right-hand buttons and the bottom caption area.',
      'Write the caption with three to five relevant hashtags (confirm the caption limit in the app).',
      'Pick the cover (use cover.png text if you like).',
      'Turn on auto captions, or rely on the burned-in ones.',
      'Disclose AI-generated content where TikTok asks for it.',
    ],
  },
  reels: {
    name: 'Instagram Reels',
    aspect: '9:16',
    titleMax: null,
    descriptionMax: 2200,
    checklist: [
      'Upload the 9:16 video as a Reel; keep text inside the centre safe area.',
      'Write the caption (confirm the limit in the app) with a few relevant hashtags.',
      'Set the cover (cover.png) and crop the grid preview to 1:1 or 4:5.',
      'Add the music credit in the caption if the track is CC BY.',
    ],
  },
  linkedin: {
    name: 'LinkedIn',
    aspect: '1:1',
    titleMax: null,
    descriptionMax: 3000,
    checklist: [
      'Upload the video natively (not a link); square or vertical works best in the feed.',
      'Upload captions.srt as the caption file.',
      'Write the post: the point in the first two lines, before "see more".',
    ],
  },
  x: {
    name: 'X',
    aspect: '16:9',
    titleMax: null,
    descriptionMax: 280,
    checklist: ['Upload the video (confirm the length limit for your account).', 'Write the post; it shows the first frame unless you pick a thumbnail.'],
  },
};

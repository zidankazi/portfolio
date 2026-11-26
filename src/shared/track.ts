export type Track = {
  title: string | null;
  artist?: string;
  url?: string;
  albumArt?: string | null;
  isPlaying: boolean;
  progressMs?: number | null;
  durationMs?: number | null;
};

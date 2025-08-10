export interface Format {
  id: string;
  itag?: number;
  videoItag?: number;
  audioItag?: number;
  quality: string;
  container: string;
  size: string;
  type: 'video' | 'audio';
  hasAudio: boolean;
  hasVideo?: boolean;
  url?: string;
}

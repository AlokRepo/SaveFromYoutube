export interface Format {
  id: string;
  quality: string;
  container: string;
  size: string;
  type: 'video' | 'audio';
  hasAudio: boolean;
  url?: string;
}

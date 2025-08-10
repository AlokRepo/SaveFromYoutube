'use server';

import { getHelp } from '@/ai/flows/help';
import type { Format } from '@/types';
import { z } from 'zod';
import ytdl from '@distube/ytdl-core';

const urlSchema = z.string().url({ message: 'Please enter a valid YouTube URL.' });

function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export async function fetchFormats(prevState: any, formData: FormData): Promise<{ formats: Format[] | null; error: string | null, url?: string, title?: string }> {
  const url = formData.get('url') as string;

  const validatedUrl = urlSchema.safeParse(url);
  if (!validatedUrl.success) {
    return { formats: null, error: validatedUrl.error.errors[0].message };
  }
  
  if (!ytdl.validateURL(url)) {
    return { formats: null, error: 'Please enter a valid YouTube URL.' };
  }

  try {
    const info = await ytdl.getInfo(url);
    
    const uniqueFormats: Format[] = [];
    const seenQualities = new Set<string>();

    info.formats
      .filter(f => f.hasVideo || f.hasAudio)
      .sort((a, b) => (b.qualityLabel ? parseInt(b.qualityLabel) : 0) - (a.qualityLabel ? parseInt(a.qualityLabel) : 0) || (b.audioBitrate || 0) - (a.audioBitrate || 0))
      .forEach(f => {
        const quality = f.qualityLabel || (f.hasAudio ? `${f.audioBitrate}kbps` : 'Unknown');
        const key = `${quality}-${f.container}`;
        
        if (!seenQualities.has(key)) {
          seenQualities.add(key);
          uniqueFormats.push({
            id: f.itag.toString(),
            itag: f.itag,
            quality: quality,
            container: f.container || 'unknown',
            size: f.contentLength ? formatBytes(parseInt(f.contentLength, 10)) : 'N/A',
            type: f.hasVideo ? 'video' : 'audio',
            hasAudio: f.hasAudio,
            hasVideo: f.hasVideo,
            url: f.url,
          });
        }
      });
      
    const sortedFormats = uniqueFormats.sort((a, b) => {
        if (a.type === 'video' && b.type === 'audio') return -1;
        if (a.type === 'audio' && b.type === 'video') return 1;
        if (a.type === 'video' && b.type === 'video') {
            return parseInt(b.quality) - parseInt(a.quality);
        }
        if (a.type === 'audio' && b.type === 'audio') {
            return parseInt(b.quality) - parseInt(a.quality);
        }
        return 0;
    });

    return { formats: sortedFormats, error: null, url, title: info.videoDetails.title };
  } catch (err: any) {
    return { formats: null, error: 'Failed to fetch formats for this video. It might be private, region-locked, or the URL is incorrect.' };
  }
}

export async function downloadFileAction(url: string, itag: number): Promise<{ success: boolean; data?: string; error?: string; filename?: string }> {
  if (!url || !itag) {
    return { success: false, error: 'Invalid download parameters.' };
  }
  
  if (!ytdl.validateURL(url)) {
    return { success: false, error: 'Invalid YouTube URL.' };
  }
  
  try {
    const info = await ytdl.getInfo(url);
    const format = ytdl.chooseFormat(info.formats, { quality: itag });
    if (!format) {
      return { success: false, error: 'Requested format not found.' };
    }
    
    const stream = ytdl(url, { format: format });
    const chunks: Buffer[] = [];
    
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    
    const buffer = Buffer.concat(chunks);
    const data = `data:${format.mimeType};base64,${buffer.toString('base64')}`;
    const title = info.videoDetails.title.replace(/[^a-zA-Z0-9\s]/g, '');
    const filename = `${title}.${format.container}`;

    return { success: true, data, filename };

  } catch(err: any) {
    return { success: false, error: err.message || 'Failed to download the video.' };
  }
}

// The action was already calling the exported wrapper function, which is correct.
// Re-adding the wrapper function to the AI flow file and updating the action to call it.
export { getHelp };

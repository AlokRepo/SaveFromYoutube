'use server';

import type { Format } from '@/types';
import { z } from 'zod';
import { getHelp } from '@/ai/flows/help';
import { path as ffmpegPath } from '@ffmpeg-installer/ffmpeg';
import { tmpdir } from 'os';
import { join } from 'path';
import { promises as fsPromises } from 'fs';
import YtDlpWrap from 'yt-dlp-wrap';

const urlSchema = z.string().url({ message: 'Please enter a valid YouTube URL.' });

function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

const commonArgs = [
  "--add-header", "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "--add-header", "Accept-Language: en-US,en;q=0.9",
  "--add-header", "Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "--add-header", "Referer: https://www.youtube.com/",
  "--no-check-certificates",
  "--geo-bypass",
  "--no-warnings",
];

export async function fetchFormats(prevState: any, formData: FormData): Promise<{ formats: Format[] | null; error: string | null, url?: string, title?: string }> {
  const url = formData.get('url') as string;

  const validatedUrl = urlSchema.safeParse(url);
  if (!validatedUrl.success) {
    return { formats: null, error: validatedUrl.error.errors[0].message };
  }
  
  const ytDlpBinaryPath = join(process.cwd(), 'node_modules/yt-dlp-wrap/bin/yt-dlp');
  const ytDlp = new YtDlpWrap(ytDlpBinaryPath);
  
  try {
    const info = await ytDlp.getVideoInfo(url, commonArgs);

    const allFormats: Format[] = info.formats
      .filter(f => (f.vcodec !== 'none' || f.acodec !== 'none') && f.filesize) // Filter out formats without size, often fragments
      .map(f => ({
        id: f.format_id,
        itag: f.format_id ? parseInt(f.format_id, 10) : undefined,
        quality: f.format_note || f.resolution || (f.acodec !== 'none' ? `${Math.round(f.abr || 0)}kbps` : 'Unknown'),
        container: f.ext,
        size: f.filesize ? formatBytes(f.filesize) : (f.filesize_approx ? `~${formatBytes(f.filesize_approx)}` : 'N/A'),
        type: f.vcodec !== 'none' ? 'video' : 'audio',
        hasVideo: f.vcodec !== 'none',
        hasAudio: f.acodec !== 'none',
        url: f.url,
      }));

    const sortedFormats = allFormats.sort((a, b) => {
        if (a.type === 'video' && b.type === 'audio') return -1;
        if (a.type === 'audio' && b.type === 'video') return 1;
        
        const qualityA = parseInt(a.quality, 10) || 0;
        const qualityB = parseInt(b.quality, 10) || 0;

        if (a.type === 'video' && b.type === 'video') {
            return qualityB - qualityA;
        }
        if (a.type === 'audio' && b.type === 'audio') {
            return qualityB - qualityA;
        }
        return 0;
    });

    return { formats: sortedFormats, error: null, url, title: info.title };
  } catch (err: any) {
    console.error(err);
    if (err.stderr?.includes("This video is private")) {
        return { formats: null, error: "This video is private and cannot be downloaded." };
    }
    if (err.stderr?.includes("Sign in to confirm your age")) {
        return { formats: null, error: "This video is age-restricted and requires login." };
    }
    return { formats: null, error: 'Failed to fetch formats for this video. It might be private, region-locked, or the URL is incorrect.' };
  }
}

export async function downloadFileAction(
    url: string,
    itag?: number,
    videoItag?: number,
    audioItag?: number
): Promise<{ success: boolean; data?: string; error?: string; filename?: string }> {
  if (!url || (!itag && (!videoItag || !audioItag))) {
    return { success: false, error: 'Invalid download parameters.' };
  }
  
  const validatedUrl = urlSchema.safeParse(url);
  if (!validatedUrl.success) {
    return { success: false, error: validatedUrl.error.errors[0].message };
  }
  
  const ytDlpBinaryPath = join(process.cwd(), 'node_modules/yt-dlp-wrap/bin/yt-dlp');
  const ytDlp = new YtDlpWrap(ytDlpBinaryPath);
  const tempDir = tmpdir();
  const tempFileId = `youtubedl-${Date.now()}`;
  let tempFilePath: string;
  
  let formatSelector = '';
  if (itag) {
    formatSelector = `${itag}`;
  } else if (videoItag && audioItag) {
    formatSelector = `${videoItag}+${audioItag}`;
  } else {
     return { success: false, error: 'Invalid format selection for download.' };
  }
  
  try {
    const info = await ytDlp.getVideoInfo(url, commonArgs);
    const title = info.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '_');
    
    // Determine the expected extension. Merging results in mp4.
    const selectedFormat = info.formats.find(f => f.format_id === `${itag}`);
    const extension = (videoItag && audioItag) ? 'mp4' : (selectedFormat?.ext || 'mp4');
    tempFilePath = join(tempDir, `${tempFileId}.${extension}`);
    const finalFilename = `${title}.${extension}`;

    await new Promise<void>((resolve, reject) => {
      const downloadArgs = [
        url,
        '-f', formatSelector,
        '--ffmpeg-location', ffmpegPath,
        '-o', tempFilePath,
        ...commonArgs,
      ];
      // Only add merge command if needed
      if(videoItag && audioItag) {
        downloadArgs.push('--merge-output-format', 'mp4');
      }

      ytDlp.exec(downloadArgs)
      .on('close', () => resolve())
      .on('error', (err) => reject(new Error(`yt-dlp error: ${err.message}`)))
      .on('ytDlpError', (err) => reject(new Error(`yt-dlp process error: ${err}`)));
    });

    const fileBuffer = await fsPromises.readFile(tempFilePath);
    const data = `data:video/${extension};base64,${fileBuffer.toString('base64')}`;
    
    // Clean up the temp file
    await fsPromises.unlink(tempFilePath);

    return { success: true, data, filename: finalFilename };

  } catch(err: any) {
    console.error('Download Error:', err);
    if (err.message?.includes("This video is private")) {
        return { success: false, error: "This video is private and cannot be downloaded." };
    }
    if (err.message?.includes("Sign in to confirm")) {
        return { success: false, error: "This video requires login to download." };
    }
    return { success: false, error: err.message || 'Failed to download the video.' };
  }
}

export { getHelp };

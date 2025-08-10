'use server';

import { getHelp } from '@/ai/flows/help';
import type { Format } from '@/types';
import { z } from 'zod';

const urlSchema = z.string().url({ message: 'Please enter a valid YouTube URL.' });

export async function fetchFormats(prevState: any, formData: FormData): Promise<{ formats: Format[] | null; error: string | null }> {
  const url = formData.get('url');

  const validatedUrl = urlSchema.safeParse(url);
  if (!validatedUrl.success) {
    return { formats: null, error: validatedUrl.error.errors[0].message };
  }
  
  // Simulate network delay and API call
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  // Simulate a random error
  if (Math.random() > 0.8) {
    return { formats: null, error: 'Failed to fetch formats for this video. It might be private or region-locked.' };
  }

  const mockFormats: Format[] = [
    { id: '1', quality: '1080p', container: 'mp4', size: '150 MB', type: 'video', hasAudio: true, url: 'https://placehold.co/600x400.png?text=Video-1080p.mp4' },
    { id: '2', quality: '720p', container: 'mp4', size: '95 MB', type: 'video', hasAudio: true, url: 'https://placehold.co/600x400.png?text=Video-720p.mp4' },
    { id: '3', quality: '480p', container: 'mp4', size: '50 MB', type: 'video', hasAudio: true, url: 'https://placehold.co/600x400.png?text=Video-480p.mp4' },
    { id: '4', quality: '1080p (video only)', container: 'webm', size: '130 MB', type: 'video', hasAudio: false, url: 'https://placehold.co/600x400.png?text=Video-1080p.webm' },
    { id: '5', quality: 'Highest', container: 'm4a', size: '12 MB', type: 'audio', hasAudio: true, url: 'https://placehold.co/600x400.png?text=Audio-Highest.m4a' },
    { id: '6', quality: 'Medium', container: 'mp3', size: '8 MB', type: 'audio', hasAudio: true, url: 'https://placehold.co/600x400.png?text=Audio-Medium.mp3' },
  ];

  return { formats: mockFormats, error: null };
}

export async function downloadFileAction(format: Format): Promise<{ success: boolean; url?: string; error?: string }> {
  // In a real app, this would handle the download logic.
  // For this demo, we'll just simulate a delay and return the mock URL.
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  if (!format.url) {
    return { success: false, error: 'No download URL available for this format.' };
  }

  return { success: true, url: format.url };
}


// The action was already calling the exported wrapper function, which is correct.
// Re-adding the wrapper function to the AI flow file and updating the action to call it.
export { getHelp };

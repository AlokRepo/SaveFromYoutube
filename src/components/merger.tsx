'use client';

import { useState } from 'react';
import type { Format } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Download, Film, Music } from 'lucide-react';

interface MergerProps {
  videoFormats: Format[];
  audioFormats: Format[];
  onMerge: (params: { videoItag: number; audioItag: number }) => void;
}

export function Merger({ videoFormats, audioFormats, onMerge }: MergerProps) {
  const [selectedVideo, setSelectedVideo] = useState<string | undefined>(undefined);
  const [selectedAudio, setSelectedAudio] = useState<string | undefined>(undefined);

  const handleMergeClick = () => {
    if (selectedVideo && selectedAudio) {
      onMerge({
        videoItag: parseInt(selectedVideo, 10),
        audioItag: parseInt(selectedAudio, 10),
      });
    }
  };

  return (
    <Card className="mt-4 border-dashed">
      <CardHeader>
        <CardTitle>Video & Audio Merger</CardTitle>
        <CardDescription>
          Select one video-only stream and one audio-only stream to merge them into a single file.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Video Format</label>
            <Select onValueChange={setSelectedVideo} value={selectedVideo}>
              <SelectTrigger>
                <SelectValue placeholder="Select a video stream" />
              </SelectTrigger>
              <SelectContent>
                {videoFormats.filter(f => !f.hasAudio).map((format) => (
                  <SelectItem key={format.id} value={format.itag!.toString()}>
                    <div className="flex items-center justify-between w-full">
                      <span>{format.quality} ({format.container})</span>
                      <span className="text-xs text-muted-foreground">{format.size}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Audio Format</label>
            <Select onValueChange={setSelectedAudio} value={selectedAudio}>
              <SelectTrigger>
                <SelectValue placeholder="Select an audio stream" />
              </SelectTrigger>
              <SelectContent>
                {audioFormats.map((format) => (
                  <SelectItem key={format.id} value={format.itag!.toString()}>
                     <div className="flex items-center justify-between w-full">
                      <span>{format.quality} ({format.container})</span>
                      <span className="text-xs text-muted-foreground">{format.size}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button 
          onClick={handleMergeClick} 
          disabled={!selectedVideo || !selectedAudio}
          className="w-full bg-accent hover:bg-accent/90"
        >
          <Download className="mr-2 h-4 w-4" />
          Merge & Download
        </Button>
      </CardContent>
    </Card>
  );
}

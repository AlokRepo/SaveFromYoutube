'use client';

import { useState, useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { fetchFormats, downloadFileAction } from '@/app/actions';
import type { Format } from '@/types';

import { Header } from '@/components/header';
import { HelpDrawer } from '@/components/help-drawer';
import { Merger } from '@/components/merger';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Download, Film, Loader2, Music, AlertCircle, X, CheckCircle, Youtube, PlayCircle, Volume2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

const initialState = {
  formats: null,
  error: null,
  url: undefined,
  title: undefined
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full md:w-auto bg-accent hover:bg-accent/90 text-accent-foreground">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Fetching...
        </>
      ) : (
        'Fetch Formats'
      )}
    </Button>
  );
}

export default function Home() {
  const [state, formAction] = useActionState(fetchFormats, initialState);
  const [downloadingFormat, setDownloadingFormat] = useState<Format | null>(null);
  const [progress, setProgress] = useState(0);
  const [isHelpOpen, setHelpOpen] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'in-progress' | 'complete' | 'error'>('idle');
  const [previewFormat, setPreviewFormat] = useState<Format | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    if (downloadState === 'in-progress' && progress < 100) {
      interval = setInterval(() => {
        setProgress((prev) => {
          // This creates a more realistic, but still fake, loading bar
          const randomIncrement = Math.random() * 5;
          const nextVal = prev + randomIncrement;
          if (nextVal >= 98) {
             // Don't let it reach 100 on its own
             clearInterval(interval!);
             return 98;
          }
          return nextVal;
        });
      }, 400);
    }
    return () => clearInterval(interval);
  }, [downloadState, progress]);
  
  const triggerBrowserDownload = (data: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = data;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setDownloadState('complete');
  };

  const handleDownload = async ({ itag, videoItag, audioItag }: { itag?: number, videoItag?: number, audioItag?: number }) => {
    if (!state.url) {
        toast({ variant: 'destructive', title: 'Download Failed', description: 'Missing video URL.' });
        return;
    }
    
    // Find a format to display info, even for merges.
    const formatInfo = state.formats?.find(f => f.itag === (itag || videoItag)) ?? null;
    setDownloadingFormat(formatInfo);
    setDownloadState('in-progress');
    setProgress(0);
    
    const result = await downloadFileAction(state.url, itag, videoItag, audioItag);

    if (result.success && result.data && result.filename) {
      setProgress(100); // Visually complete the progress
      triggerBrowserDownload(result.data, result.filename);
    } else {
      setDownloadState('error');
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: result.error || 'An unknown error occurred.',
      });
    }
  };

  const handlePreview = (format: Format) => {
    setPreviewFormat(format);
  };

  const cancelDownload = () => {
    setDownloadingFormat(null);
    setDownloadState('idle');
    setProgress(0);
  };
  
  const resetForm = () => {
    window.location.reload();
  }

  const videoFormats = state.formats?.filter(f => f.hasVideo) ?? [];
  const audioFormats = state.formats?.filter(f => !f.hasVideo && f.hasAudio) ?? [];
  const combinedFormats = state.formats?.filter(f => f.hasVideo && f.hasAudio) ?? [];


  return (
    <div className="min-h-screen bg-background text-foreground font-body">
      <Header onHelpClick={() => setHelpOpen(true)} />
      <main className="container mx-auto p-4 md:p-8 max-w-4xl">
        <div className="space-y-8">
          {!state.formats && downloadState === 'idle' && (
            <Card className="shadow-lg border-primary/20">
              <CardHeader>
                <CardTitle className="font-headline text-2xl">YouTube Video Downloader</CardTitle>
                <CardDescription>Enter a YouTube URL to see available download formats.</CardDescription>
              </CardHeader>
              <CardContent>
                <form action={formAction} className="flex flex-col md:flex-row gap-2">
                  <Input name="url" type="url" placeholder="https://www.youtube.com/watch?v=..." required className="flex-grow" />
                  <SubmitButton />
                </form>
              </CardContent>
            </Card>
          )}

          {state.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {state.formats && downloadState === 'idle' && (
            <Card className="shadow-lg border-primary/20">
              <CardHeader>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="w-full md:w-1/3 aspect-video relative rounded-md overflow-hidden">
                    <Image src={`https://i.ytimg.com/vi/${new URL(state.url!).searchParams.get('v')}/hqdefault.jpg`} alt={state.title!} layout="fill" objectFit="cover" />
                  </div>
                  <div className="w-full md:w-2/3">
                    <CardTitle className="font-headline text-xl">{state.title}</CardTitle>
                    <CardDescription className="mt-2">Select a format or use the merger to begin the download.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="combined" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="combined">Downloads</TabsTrigger>
                    <TabsTrigger value="merger">Merger</TabsTrigger>
                  </TabsList>
                  <TabsContent value="combined">
                    <div className="border rounded-lg overflow-hidden mt-4">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead>Quality</TableHead>
                            <TableHead>Format</TableHead>
                            <TableHead>Size</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {state.formats.map((format, index) => (
                            <TableRow key={`${format.id}-${index}`}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  {format.hasVideo ? <Film className="w-4 h-4 text-muted-foreground" /> : <Music className="w-4 h-4 text-muted-foreground" />}
                                  <span>{format.hasVideo ? 'Video' : 'Audio'}</span>
                                  {format.hasAudio && <Volume2 className="w-4 h-4 text-muted-foreground" />}
                                </div>
                              </TableCell>
                              <TableCell>{format.quality}</TableCell>
                              <TableCell>{format.container}</TableCell>
                              <TableCell>{format.size}</TableCell>
                              <TableCell className="text-right space-x-2">
                                <Dialog onOpenChange={(isOpen) => !isOpen && setPreviewFormat(null)}>
                                    <DialogTrigger asChild>
                                        <Button size="sm" variant="outline" onClick={() => handlePreview(format)} disabled={!format.url}>
                                          <PlayCircle className="mr-2 h-4 w-4" />
                                          Preview
                                        </Button>
                                    </DialogTrigger>
                                    {previewFormat && previewFormat.id === format.id && (
                                        <DialogContent className="max-w-4xl">
                                            <DialogHeader>
                                                <DialogTitle>Preview: {state.title} ({previewFormat.quality})</DialogTitle>
                                            </DialogHeader>
                                            <div className="aspect-video bg-black rounded-lg overflow-hidden">
                                                {previewFormat.hasVideo ? (
                                                    <video src={previewFormat.url} controls autoPlay className="w-full h-full" />
                                                ) : (
                                                    <audio src={previewFormat.url} controls autoPlay className="w-full" />
                                                )}
                                            </div>
                                        </DialogContent>
                                    )}
                                </Dialog>
                                <Button size="sm" onClick={() => handleDownload({ itag: format.itag })}>
                                  <Download className="mr-2 h-4 w-4" />
                                  Download
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                  <TabsContent value="merger">
                    <Merger 
                      videoFormats={videoFormats}
                      audioFormats={audioFormats}
                      onMerge={handleDownload}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}
          
          {downloadingFormat && (downloadState === 'in-progress' || downloadState === 'complete' || downloadState === 'error') && (
            <Card className="shadow-lg border-primary/20">
              <CardHeader>
                <CardTitle className="font-headline">
                  {downloadState === 'in-progress' && 'Downloading & Merging'}
                  {downloadState === 'complete' && 'Download Complete'}
                  {downloadState === 'error' && 'Download Failed'}
                </CardTitle>
                <CardDescription>
                  {downloadingFormat.quality} {downloadingFormat.container} ({downloadingFormat.size})
                  {downloadState === 'in-progress' && ' (This may take a moment...)'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {downloadState === 'in-progress' ? (
                  <>
                    <Progress value={progress} className="[&>div]:bg-accent" />
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-muted-foreground">{Math.min(100, Math.ceil(progress))}% complete</p>
                        <Button variant="ghost" size="sm" onClick={cancelDownload}>
                            <X className="mr-2 h-4 w-4" />
                            Cancel
                        </Button>
                    </div>
                  </>
                ) : downloadState === 'complete' ? (
                  <>
                    <Alert className="border-green-500 text-green-700 bg-green-50/50">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <AlertTitle className="text-green-800">Download Complete!</AlertTitle>
                        <AlertDescription className="text-green-700">Your file has been downloaded.</AlertDescription>
                    </Alert>
                    <Button onClick={resetForm} className="w-full">Download another video</Button>
                  </>
                ) : (
                  <>
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>Error</AlertTitle>
                      <AlertDescription>The download could not be completed. Please try another format or URL.</AlertDescription>
                    </Alert>
                    <Button onClick={() => {
                        setDownloadState('idle');
                        setDownloadingFormat(null);
                    }} variant="outline" className="w-full">Try Again</Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

        </div>
      </main>
      <HelpDrawer isOpen={isHelpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}

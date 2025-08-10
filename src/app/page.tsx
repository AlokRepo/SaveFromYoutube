'use client';

import { useState, useEffect } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { fetchFormats, downloadFileAction } from '@/app/actions';
import type { Format } from '@/types';

import { Header } from '@/components/header';
import { HelpDrawer } from '@/components/help-drawer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Download, Film, Loader2, Music, AlertCircle, X, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const initialState = {
  formats: null,
  error: null,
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
  const [state, formAction] = useFormState(fetchFormats, initialState);
  const [downloadingFormat, setDownloadingFormat] = useState<Format | null>(null);
  const [progress, setProgress] = useState(0);
  const [isHelpOpen, setHelpOpen] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'in-progress' | 'complete' | 'error'>('idle');
  const { toast } = useToast();

  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    if (downloadState === 'in-progress') {
      setProgress(0);
      interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval!);
            setDownloadState('complete');
            return 100;
          }
          return prev + Math.random() * 10;
        });
      }, 200);
    }
    return () => clearInterval(interval);
  }, [downloadState]);
  
  const handleDownload = async (format: Format) => {
    setDownloadingFormat(format);
    setDownloadState('in-progress');
    setProgress(0);
    
    const result = await downloadFileAction(format);

    if (result.success && result.url) {
      if (progress === 100 || downloadState === 'complete') {
        triggerBrowserDownload(result.url, `video.${format.container}`);
      } else {
        // Wait for progress to finish
        const progressInterval = setInterval(() => {
          if (progress >= 100) {
            triggerBrowserDownload(result.url, `video.${format.container}`);
            clearInterval(progressInterval);
          }
        }, 100);
      }
    } else {
      setDownloadState('error');
      toast({
        variant: 'destructive',
        title: 'Download Failed',
        description: result.error || 'An unknown error occurred.',
      });
    }
  };

  const triggerBrowserDownload = (url: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = url;
    // To trigger a real download, we would need a blob URL or a server that sets Content-Disposition headers.
    // For this placeholder, we'll just open it in a new tab. For real files, this would trigger a download.
    a.target = '_blank'; 
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  

  const cancelDownload = () => {
    setDownloadingFormat(null);
    setDownloadState('idle');
    setProgress(0);
  };
  
  const resetForm = () => {
    window.location.reload();
  }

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
                <CardTitle className="font-headline">Available Formats</CardTitle>
                <CardDescription>Select a format to begin the download.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="border rounded-lg overflow-hidden">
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
                      {state.formats.map((format) => (
                        <TableRow key={format.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {format.type === 'video' ? <Film className="w-5 h-5 text-muted-foreground" /> : <Music className="w-5 h-5 text-muted-foreground" />}
                              <span>{format.type === 'video' ? 'Video' : 'Audio'}</span>
                            </div>
                          </TableCell>
                          <TableCell>{format.quality}</TableCell>
                          <TableCell>{format.container}</TableCell>
                          <TableCell>{format.size}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" onClick={() => handleDownload(format)}>
                              <Download className="mr-2 h-4 w-4" />
                              Download
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
          
          {downloadingFormat && (downloadState === 'in-progress' || downloadState === 'complete') && (
            <Card className="shadow-lg border-primary/20">
              <CardHeader>
                <CardTitle className="font-headline">Downloading</CardTitle>
                <CardDescription>
                  {downloadingFormat.quality} {downloadingFormat.container} ({downloadingFormat.size})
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
                ) : (
                  <>
                    <Alert className="border-green-500 text-green-700 bg-green-50/50">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <AlertTitle className="text-green-800">Download Complete!</AlertTitle>
                        <AlertDescription className="text-green-700">Your file is ready.</AlertDescription>
                    </Alert>
                    <Button onClick={resetForm} className="w-full">Download another video</Button>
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

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Video, Play, Download, Eye, Loader2, Clock } from "lucide-react";

interface GeneratedVideo {
  id: string;
  url?: string;
  thumbnail?: string;
  topic: string;
  style: string;
  duration: number;
  status: 'processing' | 'completed' | 'failed';
  estimatedTime?: number;
}

export default function VideoGeneration() {
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState("educational");
  const [duration, setDuration] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [generatedVideos, setGeneratedVideos] = useState<GeneratedVideo[]>([]);
  const { toast } = useToast();

  const styles = [
    { value: "educational", label: "Educational", description: "Clear explanations with step-by-step breakdown" },
    { value: "entertaining", label: "Entertaining", description: "Engaging and fun presentation style" },
    { value: "professional", label: "Professional", description: "Business-focused, formal presentation" },
    { value: "storytelling", label: "Storytelling", description: "Narrative-driven explanation format" }
  ];

  const durations = [
    { value: 15, label: "15 seconds - Quick overview" },
    { value: 30, label: "30 seconds - Brief explanation" },
    { value: 60, label: "1 minute - Detailed breakdown" },
    { value: 120, label: "2 minutes - Comprehensive guide" }
  ];

  const handleGenerate = async () => {
    if (!topic.trim()) {
      toast({
        title: "Topic required",
        description: "Please enter a topic for the video you want to generate",
        variant: "destructive"
      });
      return;
    }

    setGenerating(true);

    try {
      const response = await fetch('/api/generate/video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: topic.trim(),
          style,
          duration
        }),
      });

      if (!response.ok) {
        throw new Error('Video generation failed');
      }

      const result = await response.json();
      
      const newVideo: GeneratedVideo = {
        id: result.videoId || `video_${Date.now()}`,
        topic: topic.trim(),
        style,
        duration,
        status: 'processing',
        estimatedTime: duration * 2 // Rough estimate: 2x video length for generation
      };

      setGeneratedVideos(prev => [newVideo, ...prev]);

      // Poll for completion
      if (result.videoId) {
        pollVideoStatus(result.videoId);
      }

      toast({
        title: "Video generation started",
        description: `Creating ${duration}-second ${style} video about "${topic}"`
      });

    } catch (error) {
      console.error('Video generation error:', error);
      toast({
        title: "Generation failed",
        description: "Failed to generate video. Please try again.",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  const pollVideoStatus = async (videoId: string) => {
    const maxAttempts = 60; // 10 minutes with 10-second intervals
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`/api/generate/video/${videoId}/status`);
        const status = await response.json();

        setGeneratedVideos(prev => 
          prev.map(video => 
            video.id === videoId 
              ? { 
                  ...video, 
                  status: status.status,
                  url: status.url || video.url,
                  thumbnail: status.thumbnail || video.thumbnail
                }
              : video
          )
        );

        if (status.status === 'completed' || status.status === 'failed') {
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 10000); // Poll every 10 seconds
        }
      } catch (error) {
        console.error('Video status polling error:', error);
      }
    };

    poll();
  };

  const downloadVideo = (url: string, topic: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `ai-video-${topic.slice(0, 30).replace(/[^a-zA-Z0-9]/g, '-')}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" />
            AI Video Generation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Topic Input */}
          <div className="space-y-2">
            <Label htmlFor="topic">Video Topic</Label>
            <Input
              id="topic"
              placeholder="What topic should the video explain? e.g., 'How photosynthesis works'"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          {/* Style and Duration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="style">Presentation Style</Label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger>
                  <SelectValue placeholder="Select style" />
                </SelectTrigger>
                <SelectContent>
                  {styles.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      <div className="flex flex-col">
                        <span className="font-medium">{s.label}</span>
                        <span className="text-xs text-gray-500">{s.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Video Duration</Label>
              <Select value={duration.toString()} onValueChange={(value) => setDuration(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  {durations.map((d) => (
                    <SelectItem key={d.value} value={d.value.toString()}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Generate Button */}
          <Button 
            onClick={handleGenerate} 
            disabled={generating || !topic.trim()}
            className="w-full"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating Video...
              </>
            ) : (
              <>
                <Video className="h-4 w-4 mr-2" />
                Generate Video
              </>
            )}
          </Button>

          <div className="text-xs text-gray-500 text-center">
            Video generation typically takes 2-5 minutes depending on length and complexity
          </div>
        </CardContent>
      </Card>

      {/* Generated Videos */}
      {generatedVideos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Generated Videos ({generatedVideos.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {generatedVideos.map((video) => (
                <div key={video.id} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium truncate">{video.topic}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {video.style}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          {formatTime(video.duration)}
                        </Badge>
                        <Badge 
                          variant={video.status === 'completed' ? 'default' : 
                                  video.status === 'processing' ? 'secondary' : 'destructive'}
                          className="text-xs"
                        >
                          {video.status}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {video.status === 'processing' && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Generating video...</span>
                        <span>Est. {formatTime(video.estimatedTime || 0)}</span>
                      </div>
                      <Progress value={33} className="w-full" />
                      <p className="text-xs text-gray-500">
                        Creating script, generating visuals, and rendering video
                      </p>
                    </div>
                  )}

                  {video.status === 'completed' && video.url && (
                    <div className="space-y-3">
                      <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                        <video 
                          controls 
                          className="w-full h-full"
                          poster={video.thumbnail}
                        >
                          <source src={video.url} type="video/mp4" />
                          Your browser does not support the video tag.
                        </video>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(video.url, '_blank')}
                          className="flex-1"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadVideo(video.url!, video.topic)}
                          className="flex-1"
                        >
                          <Download className="h-3 w-3 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  )}

                  {video.status === 'failed' && (
                    <div className="text-center py-4">
                      <p className="text-sm text-red-600 mb-2">Video generation failed</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setTopic(video.topic);
                          setStyle(video.style);
                          setDuration(video.duration);
                        }}
                      >
                        Retry Generation
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
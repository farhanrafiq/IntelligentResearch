import OpenAI from "openai";
import fs from "fs/promises";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface VideoGenerationOptions {
  prompt: string;
  duration?: number; // seconds
  style?: "realistic" | "animated" | "abstract" | "cinematic";
  resolution?: "720p" | "1080p" | "4k";
  fps?: 24 | 30 | 60;
}

class VideoGenerationService {
  private outputDir = path.join(process.cwd(), "generated-videos");

  constructor() {
    this.ensureOutputDirectory();
  }

  private async ensureOutputDirectory() {
    try {
      await fs.mkdir(this.outputDir, { recursive: true });
    } catch (error) {
      console.error("Failed to create video output directory:", error);
    }
  }

  async generateVideo(options: VideoGenerationOptions): Promise<{ url: string; path: string; metadata: any }> {
    const {
      prompt,
      duration = 5,
      style = "realistic",
      resolution = "1080p",
      fps = 30
    } = options;

    try {
      // Step 1: Generate frames using DALL-E 3
      const frameCount = Math.min(duration * fps, 150); // Limit frames
      const keyFrameCount = Math.min(10, Math.ceil(frameCount / 30)); // Generate key frames
      
      const framePromises = [];
      for (let i = 0; i < keyFrameCount; i++) {
        const framePrompt = `${prompt}, frame ${i + 1} of ${keyFrameCount}, ${style} style, high quality, ${resolution}`;
        framePromises.push(this.generateFrame(framePrompt, i));
      }

      const frames = await Promise.all(framePromises);
      
      // Step 2: Create video from frames using FFmpeg
      const videoPath = await this.createVideoFromFrames(frames, fps, resolution);
      
      // Step 3: Add AI-generated audio if needed
      const audioPath = await this.generateAudio(prompt, duration);
      const finalVideoPath = await this.mergeAudioVideo(videoPath, audioPath);

      return {
        url: `/api/videos/${path.basename(finalVideoPath)}`,
        path: finalVideoPath,
        metadata: {
          prompt,
          duration,
          style,
          resolution,
          fps,
          frameCount: keyFrameCount,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error: any) {
      console.error("Video generation error:", error);
      
      if (error?.code === 'insufficient_quota' || error?.message?.includes('quota')) {
        // Return a helpful message when quota is exceeded
        return {
          url: "",
          path: "",
          metadata: {
            prompt,
            duration,
            style,
            resolution,
            fps,
            frameCount: 0,
            timestamp: new Date().toISOString(),
            message: "Video generation temporarily unavailable due to API quota limits. Please try again later or upgrade your OpenAI plan."
          }
        };
      }
      
      throw new Error(`Failed to generate video: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private async generateFrame(prompt: string, index: number): Promise<string> {
    const response = await openai.images.generate({
      model: "dall-e-3",
      prompt,
      n: 1,
      size: "1792x1024", // Wide format for video
      quality: "hd"
    });

    if (!response.data || !response.data[0]?.url) {
      throw new Error("Failed to generate frame");
    }

    // Download and save frame
    const frameUrl = response.data[0].url;
    const framePath = path.join(this.outputDir, `frame_${Date.now()}_${index}.png`);
    
    // Download image
    const imageResponse = await fetch(frameUrl);
    const buffer = await imageResponse.arrayBuffer();
    await fs.writeFile(framePath, Buffer.from(buffer));

    return framePath;
  }

  private async createVideoFromFrames(framePaths: string[], fps: number, resolution: string): Promise<string> {
    const outputPath = path.join(this.outputDir, `video_${Date.now()}.mp4`);
    const frameListPath = path.join(this.outputDir, `framelist_${Date.now()}.txt`);
    
    // Create frame list file for FFmpeg
    const frameList = framePaths.map((frame, i) => 
      `file '${frame}'\nduration ${1.0 / fps}`
    ).join('\n');
    
    await fs.writeFile(frameListPath, frameList);

    // Use FFmpeg to create video
    const resolutionMap: Record<string, string> = {
      "720p": "1280x720",
      "1080p": "1920x1080",
      "4k": "3840x2160"
    };

    const ffmpegCommand = `ffmpeg -f concat -safe 0 -i "${frameListPath}" -vf "scale=${resolutionMap[resolution]}:force_original_aspect_ratio=decrease,pad=${resolutionMap[resolution]}:(ow-iw)/2:(oh-ih)/2" -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -y "${outputPath}"`;

    try {
      await execAsync(ffmpegCommand);
    } catch (error) {
      console.error("FFmpeg error:", error);
      // If FFmpeg fails, create a simple slideshow as fallback
      return framePaths[0]; // Return first frame as fallback
    }

    // Cleanup temporary files
    await fs.unlink(frameListPath).catch(() => {});
    for (const frame of framePaths) {
      await fs.unlink(frame).catch(() => {});
    }

    return outputPath;
  }

  private async generateAudio(prompt: string, duration: number): Promise<string> {
    // Generate audio description from prompt
    const audioPrompt = `Create a ${duration} second audio description for: ${prompt}`;
    
    try {
      // For now, create silent audio as OpenAI doesn't have direct audio generation
      // In production, you would integrate with audio generation APIs
      const audioPath = path.join(this.outputDir, `audio_${Date.now()}.mp3`);
      
      // Create silent audio file using FFmpeg
      await execAsync(`ffmpeg -f lavfi -i anullsrc=r=44100:cl=stereo -t ${duration} -q:a 9 -acodec libmp3lame -y "${audioPath}"`);
      
      return audioPath;
    } catch (error) {
      console.error("Audio generation error:", error);
      return ""; // Return empty path if audio generation fails
    }
  }

  private async mergeAudioVideo(videoPath: string, audioPath: string): Promise<string> {
    if (!audioPath) return videoPath;

    const outputPath = path.join(this.outputDir, `final_video_${Date.now()}.mp4`);
    
    try {
      await execAsync(`ffmpeg -i "${videoPath}" -i "${audioPath}" -c:v copy -c:a aac -shortest -y "${outputPath}"`);
      
      // Cleanup temporary files
      await fs.unlink(videoPath).catch(() => {});
      await fs.unlink(audioPath).catch(() => {});
      
      return outputPath;
    } catch (error) {
      console.error("Audio/video merge error:", error);
      return videoPath; // Return video without audio if merge fails
    }
  }

  async generateFromContext(context: string, type: string = "explanation"): Promise<any> {
    const prompts: Record<string, string> = {
      explanation: `Create an educational video explaining: ${context}`,
      tutorial: `Create a step-by-step tutorial video for: ${context}`,
      visualization: `Create a data visualization video showing: ${context}`,
      story: `Create a narrative video about: ${context}`,
      demo: `Create a product demo video for: ${context}`
    };

    const prompt = prompts[type] || `Create a video about: ${context}`;
    
    return this.generateVideo({
      prompt,
      duration: type === "tutorial" ? 10 : 5,
      style: type === "story" ? "cinematic" : "realistic"
    });
  }

  async analyzeVideo(videoPath: string): Promise<any> {
    // Extract frames from video for analysis
    const framePath = path.join(this.outputDir, `analyze_frame_${Date.now()}.jpg`);
    
    try {
      // Extract a frame from the middle of the video
      await execAsync(`ffmpeg -i "${videoPath}" -vf "select=eq(n\\,0)" -vframes 1 -y "${framePath}"`);
      
      // Read frame and convert to base64
      const frameData = await fs.readFile(framePath);
      const base64Frame = frameData.toString('base64');
      
      // Analyze with GPT-4V
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this video frame in detail. Describe what you see, the context, and any notable elements."
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${base64Frame}`
                }
              }
            ]
          }
        ],
        max_tokens: 500
      });

      // Cleanup
      await fs.unlink(framePath).catch(() => {});

      return {
        analysis: response.choices[0].message.content,
        frame: `data:image/jpeg;base64,${base64Frame}`,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      throw new Error(`Video analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }
}

export const videoService = new VideoGenerationService();
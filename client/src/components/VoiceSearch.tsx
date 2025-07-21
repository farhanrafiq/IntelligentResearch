import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Mic, MicOff, X, Check } from "lucide-react";

interface VoiceSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onResult: (query: string) => void;
}

// Extend window interface for speech recognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function VoiceSearch({ isOpen, onClose, onResult }: VoiceSearchProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      
      recognitionInstance.continuous = true;
      recognitionInstance.interimResults = true;
      recognitionInstance.lang = 'en-US';

      recognitionInstance.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setTranscript(finalTranscript);
        }
      };

      recognitionInstance.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionInstance.onend = () => {
        setIsListening(false);
      };

      setRecognition(recognitionInstance);
    }
  }, []);

  const startListening = () => {
    if (recognition) {
      setTranscript("");
      setIsListening(true);
      recognition.start();
    }
  };

  const stopListening = () => {
    if (recognition) {
      recognition.stop();
      setIsListening(false);
    }
  };

  const handleDone = () => {
    if (transcript.trim()) {
      onResult(transcript.trim());
    }
    handleClose();
  };

  const handleClose = () => {
    stopListening();
    setTranscript("");
    onClose();
  };

  useEffect(() => {
    if (isOpen && recognition) {
      startListening();
    }
    return () => {
      if (recognition) {
        recognition.stop();
      }
    };
  }, [isOpen]);

  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="glass-morphism border border-white/10 bg-slate-900">
          <div className="text-center py-8">
            <MicOff className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Voice Search Not Available</h3>
            <p className="text-gray-400">Your browser doesn't support speech recognition.</p>
            <Button onClick={handleClose} className="mt-4">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="glass-morphism border border-white/10 bg-slate-900 max-w-md">
        <div className="text-center py-8">
          <div className="relative mx-auto w-24 h-24 mb-6">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center ${
              isListening ? 'animate-pulse bg-neon-cyan/20' : 'bg-gray-700'
            }`}>
              <Mic className={`h-12 w-12 ${isListening ? 'text-neon-cyan' : 'text-gray-400'}`} />
            </div>
            {isListening && (
              <div className="absolute inset-0 rounded-full border-2 border-neon-cyan animate-ping"></div>
            )}
          </div>
          
          <h3 className="text-xl font-semibold mb-2">
            {isListening ? "Listening..." : "Voice Search"}
          </h3>
          
          <p className="text-gray-400 mb-6">
            {isListening ? "Speak your question clearly" : "Click the microphone to start"}
          </p>
          
          {/* Voice Visualization */}
          {isListening && (
            <div className="flex items-center justify-center space-x-1 mb-6">
              {[...Array(7)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-neon-cyan rounded-full animate-pulse"
                  style={{
                    height: `${20 + Math.random() * 20}px`,
                    animationDelay: `${i * 100}ms`
                  }}
                />
              ))}
            </div>
          )}
          
          {transcript && (
            <div className="mb-6 p-3 glass-morphism rounded-lg border border-neon-cyan/30">
              <p className="text-sm text-gray-300">"{transcript}"</p>
            </div>
          )}
          
          <div className="flex space-x-4">
            <Button
              variant="ghost"
              onClick={handleClose}
              className="flex-1 glass-morphism hover:border-red-500 hover:text-red-500 transition-all duration-300"
            >
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
            
            {isListening ? (
              <Button
                onClick={stopListening}
                className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
              >
                <MicOff className="mr-2 h-4 w-4" />
                Stop
              </Button>
            ) : transcript ? (
              <Button
                onClick={handleDone}
                className="flex-1 bg-gradient-to-r from-neon-cyan to-neon-purple hover:shadow-neon-lg transition-all duration-300"
              >
                <Check className="mr-2 h-4 w-4" />
                Search
              </Button>
            ) : (
              <Button
                onClick={startListening}
                className="flex-1 bg-gradient-to-r from-neon-cyan to-neon-purple hover:shadow-neon-lg transition-all duration-300"
              >
                <Mic className="mr-2 h-4 w-4" />
                Start
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

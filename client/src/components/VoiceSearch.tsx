import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react";

// Extend Window interface for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface VoiceSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onResult: (transcript: string) => void;
}

export default function VoiceSearch({ isOpen, onClose, onResult }: VoiceSearchProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        setIsSupported(false);
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(finalTranscript + interimTranscript);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = () => {
    if (recognitionRef.current && isSupported) {
      setTranscript("");
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleSubmit = () => {
    if (transcript.trim()) {
      onResult(transcript.trim());
      setTranscript("");
      onClose();
    }
  };

  const handleClose = () => {
    stopListening();
    setTranscript("");
    onClose();
  };

  if (!isSupported) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Voice Search Not Supported</DialogTitle>
          </DialogHeader>
          <div className="p-4 text-center">
            <VolumeX className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">
              Voice search is not supported in your browser. Please try using Chrome, Safari, or Edge.
            </p>
            <button 
              onClick={handleClose} 
              className="mt-4 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            Voice Search
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col items-center space-y-6 p-6">
          <div className="relative">
            <Button
              size="lg"
              onClick={isListening ? stopListening : startListening}
              className={`h-24 w-24 rounded-full ${
                isListening 
                  ? "bg-red-500 hover:bg-red-600 animate-pulse" 
                  : "bg-blue-500 hover:bg-blue-600"
              }`}
            >
              {isListening ? (
                <MicOff className="h-8 w-8" />
              ) : (
                <Mic className="h-8 w-8" />
              )}
            </Button>
            
            {isListening && (
              <div className="absolute inset-0 rounded-full border-4 border-red-300 animate-ping"></div>
            )}
          </div>
          
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">
              {isListening ? "Listening... Speak your question" : "Click the microphone to start"}
            </p>
            
            {transcript && (
              <div className="bg-gray-50 p-3 rounded-lg border min-h-[60px] max-w-sm">
                <p className="text-sm text-gray-800">
                  {transcript || "Your voice input will appear here..."}
                </p>
              </div>
            )}
          </div>
          
          <div className="flex gap-2 w-full">
            <button 
              onClick={handleClose} 
              className="flex-1 py-2 px-4 bg-gray-50 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors font-medium"
            >
              Cancel
            </button>
            <button 
              onClick={handleSubmit} 
              disabled={!transcript.trim()}
              className="flex-1 py-2 px-4 bg-gray-900 text-white hover:bg-gray-800 disabled:opacity-50 rounded-lg transition-colors font-medium"
            >
              Search
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}
import React, { useState, useCallback } from 'react';
import Recorder from './components/Recorder';
import Preview from './components/Preview';
import FileUpload from './components/FileUpload';
import TextEditor from './components/TextEditor';
import Spinner from './components/Spinner';
import { transcribeAudio } from './services/geminiService';
import { TranscriptionResult } from './types';

type View = 'recorder' | 'preview';
type Tab = 'audio' | 'video';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('audio');
  
  // --- Audio Tab State & Logic ---
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<TranscriptionResult[]>([]);
  const [isTranscribingAudio, setIsTranscribingAudio] = useState(false);
  const [progressMessage, setProgressMessage] = useState('');

  const handleFilesChange = useCallback((selectedFiles: File[]) => {
    setFiles(selectedFiles);
    if (selectedFiles.length === 0) {
      setResults([]);
      setProgressMessage('');
    }
  }, []);

  const handleTranscribeAudio = async () => {
    if (files.length === 0 || isTranscribingAudio) return;
  
    setIsTranscribingAudio(true);
    const initialResults: TranscriptionResult[] = files.map(file => ({
      filename: file.name,
      status: 'pending',
      text: '',
    }));
    setResults(initialResults);
  
    let completedCount = 0;
    setProgressMessage(`Processing 0 / ${files.length} files...`);
  
    const transcriptionPromises = files.map(async (file, index) => {
      // Set status to processing
      setResults(prev => prev.map((r, i) => i === index ? { ...r, status: 'processing' } : r));
      
      try {
        const transcriptionText = await transcribeAudio(file);
        if (transcriptionText.toLowerCase().includes('error')) {
            throw new Error(transcriptionText);
        }
        setResults(prev => prev.map((r, i) => i === index ? { ...r, status: 'success', text: transcriptionText } : r));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        setResults(prev => prev.map((r, i) => i === index ? { ...r, status: 'error', error: errorMessage } : r));
      } finally {
        completedCount++;
        setProgressMessage(`Processing ${completedCount} / ${files.length} files...`);
      }
    });
  
    await Promise.all(transcriptionPromises);
    setProgressMessage(`All transcriptions completed!`);
    setIsTranscribingAudio(false);
  };


  // --- Video Tab State & Logic ---
  const [view, setView] = useState<View>('recorder');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [videoTranscription, setVideoTranscription] = useState<string>('');
  const [isTranscribingVideo, setIsTranscribingVideo] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<string>('');

  const handleRecordingComplete = useCallback((videoBlob: Blob, audioBlob: Blob | null) => {
    setRecordedBlob(videoBlob);
    setRecordedAudioBlob(audioBlob);
    setVideoTranscription('');
    setVideoError('');
    setIsTranscribingVideo(false);
    setView('preview');
  }, []);

  const handleRecordAgain = useCallback(() => {
    setRecordedBlob(null);
    setRecordedAudioBlob(null);
    setVideoTranscription('');
    setVideoError('');
    setView('recorder');
  }, []);
  
  const handleTranscribeVideo = useCallback(async () => {
    if (!recordedAudioBlob) {
      setVideoError("No audio track was recorded to transcribe.");
      return;
    }

    setIsTranscribingVideo(true);
    setVideoError('');
    setVideoTranscription('');
    
    try {
        const audioFile = new File([recordedAudioBlob], "recording_audio.webm", { type: recordedAudioBlob.type });
        const result = await transcribeAudio(audioFile);
        if (result.toLowerCase().includes('error')) {
            throw new Error(result);
        }
        setVideoTranscription(result);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setVideoError(errorMessage);
        console.error("Transcription failed:", err);
    } finally {
        setIsTranscribingVideo(false);
    }
  }, [recordedAudioBlob]);

  const TabButton: React.FC<{tabName: Tab, label: string}> = ({ tabName, label }) => (
    <button
        onClick={() => setActiveTab(tabName)}
        className={`px-6 py-2 text-lg font-semibold rounded-md transition-colors duration-200 ${activeTab === tabName ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
    >
        {label}
    </button>
  )

  return (
    <div className="bg-gray-900 min-h-screen text-white flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-300">
             رونویس صوتی و تصویری
          </h1>
          <p className="mt-2 text-lg text-gray-400" dir='rtl'>
            فایل های صوتی را رونویسی کنید یا صفحه نمایش خود را برای تجزیه و تحلیل هوش مصنوعی ضبط کنید
          </p>
        </header>

        <nav className="flex justify-center gap-4 mb-8">
            <TabButton tabName='audio' label='رونویسی فایل صوتی' />
            <TabButton tabName='video' label='ضبط جدید' />
        </nav>

        <main className="space-y-6">
            {activeTab === 'audio' && (
                <div className="flex flex-col items-center gap-6">
                    <FileUpload onFilesChange={handleFilesChange} isTranscribing={isTranscribingAudio} />
                    {files.length > 0 && (
                        <button
                            onClick={handleTranscribeAudio}
                            disabled={isTranscribingAudio}
                            className="flex items-center justify-center py-3 px-8 text-lg font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors"
                        >
                            {isTranscribingAudio ? <Spinner/> : `Transcribe ${files.length} File(s)`}
                        </button>
                    )}
                    {progressMessage && (
                       <p className="text-center text-green-400 bg-green-900/30 p-3 rounded-md">{progressMessage}</p>
                    )}
                    <TextEditor results={results} isTranscribing={isTranscribingAudio} />
                </div>
            )}
            {activeTab === 'video' && (
              <>
                {view === 'recorder' && <Recorder onRecordingComplete={handleRecordingComplete} />}
                {view === 'preview' && recordedBlob && (
                    <Preview 
                        blob={recordedBlob}
                        transcription={videoTranscription}
                        isTranscribing={isTranscribingVideo}
                        isAudioAvailable={!!recordedAudioBlob}
                        error={videoError}
                        onTranscribe={handleTranscribeVideo}
                        onRecordAgain={handleRecordAgain}
                    />
                )}
              </>
            )}
        </main>
        
        <footer className="text-center mt-12 text-gray-600 text-sm">
            <p>Powered by Google Gemini</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
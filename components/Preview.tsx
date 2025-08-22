import React, { useEffect, useRef, useState } from 'react';
import Spinner from './Spinner';

interface PreviewProps {
    blob: Blob;
    transcription: string;
    isTranscribing: boolean;
    isAudioAvailable: boolean;
    error: string;
    onTranscribe: () => void;
    onRecordAgain: () => void;
}

const ClipboardIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 18 20">
        <path d="M16 1h-3.278A1.992 1.992 0 0 0 11 0H7a1.993 1.993 0 0 0-1.722 1H2a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2Zm-3 14H5a1 1 0 0 1 0-2h8a1 1 0 0 1 0 2Zm0-4H5a1 1 0 0 1 0-2h8a1 1 0 0 1 0 2Zm0-4H5a1 1 0 0 1 0-2h8a1 1 0 1 1 0 2Z"/>
    </svg>
);

const CheckIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 12">
        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M1 5.917 5.724 10.5 15 1.5"/>
    </svg>
);


const Preview: React.FC<PreviewProps> = ({ blob, transcription, isTranscribing, isAudioAvailable, error, onTranscribe, onRecordAgain }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [videoUrl, setVideoUrl] = useState<string>('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        
        return () => {
            URL.revokeObjectURL(url);
        };
    }, [blob]);
    
    const handleDownload = () => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `recording-${new Date().toISOString()}.webm`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
    };

    const handleCopy = () => {
        if (!transcription) return;
        navigator.clipboard.writeText(transcription).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Video Player & Controls */}
                <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 space-y-4">
                   <h2 className="text-xl font-bold text-gray-200">Recording Preview</h2>
                    <div className="aspect-video bg-black rounded-md overflow-hidden">
                        <video ref={videoRef} src={videoUrl} controls className="w-full h-full"></video>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={handleDownload}
                            className="flex-1 w-full flex items-center justify-center py-2 px-4 text-sm font-semibold rounded-lg bg-gray-600 hover:bg-gray-700 transition-colors"
                        >
                            Download Video
                        </button>
                        <button
                            onClick={onRecordAgain}
                            className="flex-1 w-full flex items-center justify-center py-2 px-4 text-sm font-semibold rounded-lg bg-gray-600 hover:bg-gray-700 transition-colors"
                        >
                            Record Again
                        </button>
                    </div>
                </div>

                {/* Transcription Area */}
                <div className="bg-gray-800 rounded-lg p-4 border border-gray-700 flex flex-col space-y-4">
                    <div className="flex-shrink-0">
                        <button
                            onClick={onTranscribe}
                            disabled={isTranscribing || !isAudioAvailable}
                            title={!isAudioAvailable ? "No audio was recorded to transcribe." : "Transcribe audio from video"}
                            className="w-full flex items-center justify-center py-3 px-5 text-lg font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:text-gray-400 transition-colors"
                        >
                            {isTranscribing ? (
                                <>
                                    <Spinner className="text-white" />
                                    <span className="ml-2">Transcribing...</span>
                                </>
                            ) : (
                                'Transcribe Audio'
                            )}
                        </button>
                    </div>
                    
                    <div className="flex-grow flex flex-col bg-gray-700/50 rounded-md p-1 min-h-[200px] lg:min-h-0">
                         <div className="flex justify-between items-center p-2">
                             <h3 className="font-semibold text-gray-300">Transcription Result</h3>
                             {transcription && (
                                <button
                                    onClick={handleCopy}
                                    title={copied ? "Copied!" : "Copy to clipboard"}
                                    className="p-2 text-gray-400 hover:bg-gray-600 rounded-md transition-colors"
                                >
                                    {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <ClipboardIcon className="w-4 h-4" />}
                                </button>
                             )}
                         </div>
                         <div className="flex-grow p-2">
                            {isTranscribing && (
                                <div className="flex items-center justify-center h-full text-gray-400">
                                    <p>Processing video and generating text...</p>
                                </div>
                            )}
                            {error && (
                                <div className="flex items-center justify-center h-full text-red-400 text-center p-4">
                                    <p>Error: {error}</p>
                                </div>
                            )}
                            {!isTranscribing && !error && transcription && (
                                <textarea
                                    className="w-full h-full bg-transparent text-gray-200 resize-none border-0 focus:ring-0"
                                    readOnly
                                    dir="rtl"
                                    value={transcription}
                                ></textarea>
                            )}
                             {!isTranscribing && !error && !transcription && (
                                <div className="flex items-center justify-center h-full text-gray-500 text-center">
                                    <p dir="rtl">...متن رونویسی شده در اینجا ظاهر می شود</p>
                                </div>
                            )}
                         </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Preview;
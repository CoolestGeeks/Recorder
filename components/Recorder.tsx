import React, { useState, useRef, useEffect } from 'react';

// --- ICONS ---
const DesktopIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm2-2a1 1 0 00-1 1v6a1 1 0 001 1h10a1 1 0 001-1V5a1 1 0 00-1-1H5z" clipRule="evenodd" />
      <path d="M4 14a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1z" />
    </svg>
 );
const TabIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm2-2a1 1 0 00-1 1v10a1 1 0 001 1h12a1 1 0 001-1V5a1 1 0 00-1-1H4z" clipRule="evenodd" />
        <path d="M6 3a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1z" />
    </svg>
);
const WebcamIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 9a3 3 0 100-6 3 3 0 000 6z" />
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a4 4 0 100 8 4 4 0 000-8z" clipRule="evenodd" />
    </svg>
);
const MicOnIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
        <path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4z" />
        <path fillRule="evenodd" d="M10 18a7 7 0 007-7h-2a5 5 0 01-5 5v2zM3 11a7 7 0 007 7v-2a5 5 0 01-5-5H3z" clipRule="evenodd" />
        <path d="M13 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);
const MicOffIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm1-1a1 1 0 012 0v4a1 1 0 11-2 0V4z" clipRule="evenodd" />
        <path d="M13 11a3 3 0 11-6 0 3 3 0 016 0z" />
        <path fillRule="evenodd" d="M10 18a7 7 0 007-7h-2a5 5 0 01-5 5v2zM3 11a7 7 0 007 7v-2a5 5 0 01-5-5H3z" clipRule="evenodd" />
        <path stroke="currentColor" strokeWidth="1.5" d="M3.22 3.22l13.56 13.56" />
    </svg>
);


interface RecorderProps {
    onRecordingComplete: (videoBlob: Blob, audioBlob: Blob | null) => void;
}

type RecordingSource = 'desktop' | 'tab' | 'camera';
type RecordingStatus = 'idle' | 'configuring' | 'recording' | 'error';


const Recorder: React.FC<RecorderProps> = ({ onRecordingComplete }) => {
    const [source, setSource] = useState<RecordingSource>('tab');
    const [micEnabled, setMicEnabled] = useState(true);
    const [webcamEnabled, setWebcamEnabled] = useState(false);
    const [status, setStatus] = useState<RecordingStatus>('idle');
    const [error, setError] = useState('');
    
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioRecorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const recordedChunksRef = useRef<Blob[]>([]);
    const recordedAudioChunksRef = useRef<Blob[]>([]);
    
    const cleanupStreams = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        mediaRecorderRef.current = null;
        audioRecorderRef.current = null;
    };

    const startRecording = async () => {
        if (status === 'recording') return;
        
        setError('');
        setStatus('configuring');
        recordedChunksRef.current = [];
        recordedAudioChunksRef.current = [];
        
        try {
            let displayStream: MediaStream | null = null;
            let webcamStream: MediaStream | null = null;
            let micStream: MediaStream | null = null;

            // Get all required streams first
            if (source === 'camera') {
                webcamStream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (micEnabled) {
                    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                }
            } else { // Desktop or Tab
                displayStream = await navigator.mediaDevices.getDisplayMedia({
                    video: { displaySurface: source === 'tab' ? 'browser' : 'monitor' },
                    audio: true // Request tab/system audio
                });
                if (webcamEnabled) {
                     webcamStream = await navigator.mediaDevices.getUserMedia({ video: true });
                }
                if (micEnabled) {
                    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                }
            }

            const videoTracks = [
                ...(displayStream?.getVideoTracks() || []),
                ...(webcamStream?.getVideoTracks() || []),
            ];
            const audioTracks = [
                ...(displayStream?.getAudioTracks() || []),
                ...(micStream?.getAudioTracks() || []),
            ];

            if (videoTracks.length === 0 && source !== 'camera') {
                 throw new Error("No video source selected for screen recording.");
            }
             if (videoTracks.length === 0 && audioTracks.length === 0) {
                throw new Error("No video or audio source available to record.");
            }

            streamRef.current = new MediaStream([...videoTracks, ...audioTracks]);

            // --- Setup Main Video Recorder ---
            const mimeType = 'video/webm; codecs=vp8,opus';
            const options = MediaRecorder.isTypeSupported(mimeType) ? { mimeType } : {};
            const recorder = new MediaRecorder(streamRef.current, options);
            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) recordedChunksRef.current.push(event.data);
            };
            
            recorder.onstop = () => {
                const videoMime = mediaRecorderRef.current?.mimeType || 'video/webm';
                const videoBlob = new Blob(recordedChunksRef.current, { type: videoMime });

                let audioBlob: Blob | null = null;
                if (audioRecorderRef.current && recordedAudioChunksRef.current.length > 0) {
                     const audioMime = audioRecorderRef.current.mimeType || 'audio/webm';
                     audioBlob = new Blob(recordedAudioChunksRef.current, { type: audioMime });
                }
                
                onRecordingComplete(videoBlob, audioBlob);
                cleanupStreams();
                setStatus('idle');
            };

            // When the user stops sharing via the browser UI
            streamRef.current.getVideoTracks()[0].onended = () => stopRecording();

            // --- Setup Audio-Only Recorder ---
            if (audioTracks.length > 0) {
                const audioOnlyStream = new MediaStream(audioTracks);
                const audioOptions = { mimeType: 'audio/webm; codecs=opus' };
                if (MediaRecorder.isTypeSupported(audioOptions.mimeType)) {
                    const audioRecorder = new MediaRecorder(audioOnlyStream, audioOptions);
                    audioRecorderRef.current = audioRecorder;
                    audioRecorder.ondataavailable = (e) => {
                        if (e.data.size > 0) recordedAudioChunksRef.current.push(e.data);
                    };
                    audioRecorder.start();
                }
            }

            recorder.start();
            setStatus('recording');

        } catch (err) {
            console.error("Error starting recording:", err);
            const message = err instanceof Error ? err.message : 'An unknown error occurred.';
            if (err.name === 'NotAllowedError') {
                 setError('Permission to access screen or microphone was denied. Please grant permissions and try again.');
            } else {
                 setError(`Failed to start recording: ${message}`);
            }
            setStatus('error');
            cleanupStreams();
        }
    };
    
    const stopRecording = () => {
        if (mediaRecorderRef.current?.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
        if (audioRecorderRef.current?.state === 'recording') {
            audioRecorderRef.current.stop();
        }
        cleanupStreams();
    };
    
    useEffect(() => {
        return () => cleanupStreams();
    }, []);

    const SourceButton: React.FC<{ type: RecordingSource; icon: React.ReactNode; label: string }> = ({ type, icon, label }) => {
        const isActive = source === type;
        return (
            <button
                onClick={() => setSource(type)}
                className={`flex-1 p-4 flex flex-col items-center justify-center gap-2 rounded-lg transition-all duration-200 border-2 ${isActive ? 'bg-blue-600/30 border-blue-500' : 'bg-gray-700/50 border-gray-600 hover:bg-gray-700'}`}
            >
                {icon}
                <span className={`font-semibold text-sm ${isActive ? 'text-white' : 'text-gray-300'}`}>{label}</span>
            </button>
        );
    };

    const ToggleSwitch: React.FC<{ enabled: boolean; setEnabled: (e: boolean) => void; label: string; onIcon: React.ReactNode; offIcon: React.ReactNode }> = ({ enabled, setEnabled, label, onIcon, offIcon }) => (
        <label className="flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-2">
                {enabled ? onIcon : offIcon}
                <span className="text-gray-300">{label}</span>
            </div>
            <div className="relative">
                <input type="checkbox" className="sr-only" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
                <div className={`block w-12 h-6 rounded-full transition-colors ${enabled ? 'bg-blue-500' : 'bg-gray-600'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${enabled ? 'transform translate-x-6' : ''}`}></div>
            </div>
        </label>
    );

    if (status === 'recording') {
        return (
             <div className="bg-gray-800 border-2 border-dashed border-gray-600 rounded-lg p-8 flex flex-col items-center justify-center text-center">
                <div className="flex items-center gap-3 text-red-500 mb-4">
                     <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                    <h2 className="text-xl font-bold text-gray-200">Recording in Progress...</h2>
                </div>
                <p className="text-gray-400 mb-6">Click the button below or use the browser's controls to stop.</p>
                <button onClick={stopRecording} className="px-8 py-3 bg-red-600 hover:bg-red-700 rounded-lg text-white font-bold transition-colors">
                    Stop Recording
                </button>
            </div>
        )
    }

    return (
        <div className="bg-gray-800 rounded-lg p-6 shadow-xl border border-gray-700 space-y-6">
            <div className="grid grid-cols-3 gap-4">
                <SourceButton type="tab" icon={<TabIcon className="w-8 h-8 text-blue-400"/>} label="Browser Tab" />
                <SourceButton type="desktop" icon={<DesktopIcon className="w-8 h-8 text-purple-400"/>} label="Desktop" />
                <SourceButton type="camera" icon={<WebcamIcon className="w-8 h-8 text-green-400"/>} label="Camera Only" />
            </div>

            <div className="bg-gray-700/50 p-4 rounded-lg space-y-4">
                <ToggleSwitch enabled={micEnabled} setEnabled={setMicEnabled} label="Microphone" onIcon={<MicOnIcon className="w-5 h-5 text-green-400"/>} offIcon={<MicOffIcon className="w-5 h-5 text-gray-400"/>} />
                 {source !== 'camera' && (
                    <ToggleSwitch enabled={webcamEnabled} setEnabled={setWebcamEnabled} label="Embed Webcam" onIcon={<WebcamIcon className="w-5 h-5 text-green-400"/>} offIcon={<WebcamIcon className="w-5 h-5 text-gray-400"/>} />
                 )}
            </div>
            
            {error && <p className="text-center text-red-400 bg-red-900/30 p-3 rounded-md">{error}</p>}

            <button
                onClick={startRecording}
                disabled={status === 'configuring'}
                className="w-full flex items-center justify-center py-3 px-5 text-lg font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed disabled:text-gray-400 transition-colors duration-300"
            >
                {status === 'configuring' ? 'Preparing...' : 'Record'}
            </button>
        </div>
    );
};

export default Recorder;
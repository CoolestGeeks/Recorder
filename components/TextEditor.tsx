
import React, { useState } from 'react';
import { TranscriptionResult } from '../types';
import Spinner from './Spinner';

interface TextEditorProps {
  results: TranscriptionResult[];
  isTranscribing: boolean;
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

const TextEditor: React.FC<TextEditorProps> = ({ results }) => {
  const [copied, setCopied] = useState(false);
  const [singleCopied, setSingleCopied] = useState<number | null>(null);

  const handleCopyAll = () => {
    const allText = results
      .filter(r => r.status === 'success')
      .map(r => `--- ${r.filename} ---\n${r.text}`)
      .join('\n\n');
      
    if (allText) {
      navigator.clipboard.writeText(allText).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const handleCopySingle = (text: string, index: number) => {
    navigator.clipboard.writeText(text).then(() => {
        setSingleCopied(index);
        setTimeout(() => setSingleCopied(null), 2000);
    });
  };

  if (results.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-4xl mx-auto mt-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-200">Transcription Results</h2>
        {results.some(r => r.status === 'success') && (
          <button
            onClick={handleCopyAll}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold rounded-md bg-gray-600 hover:bg-gray-500 transition-colors"
          >
            {copied ? <CheckIcon className="w-4 h-4 text-green-400" /> : <ClipboardIcon className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy All'}
          </button>
        )}
      </div>

      <div className="space-y-4">
        {results.map((result, index) => (
          <div key={index} dir="rtl" className="bg-gray-800 border border-gray-700 rounded-lg p-4">
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2 font-semibold text-gray-300">
                {result.status === 'processing' && <Spinner className="w-4 h-4 text-blue-400" />}
                {result.status === 'success' && <CheckIcon className="w-4 h-4 text-green-400" />}
                {result.status === 'error' && <span className="text-red-400">&times;</span>}
                <span>{result.filename}</span>
              </div>
              {result.status === 'success' && (
                <button
                    onClick={() => handleCopySingle(result.text, index)}
                    title={singleCopied === index ? "Copied!" : "Copy"}
                    className="p-2 text-gray-400 hover:bg-gray-700 rounded-md transition-colors"
                >
                   {singleCopied === index ? <CheckIcon className="w-4 h-4 text-green-400" /> : <ClipboardIcon className="w-4 h-4" />}
                </button>
              )}
            </div>
            <div className="text-gray-200 bg-gray-900/50 p-3 rounded-md min-h-[50px]">
              {result.status === 'processing' && <p className="text-gray-400">...در حال پردازش</p>}
              {result.status === 'error' && <p className="text-red-400">{result.error}</p>}
              {result.status === 'success' && <p className="whitespace-pre-wrap">{result.text}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TextEditor;

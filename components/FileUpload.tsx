
import React, { useCallback, useState } from 'react';

interface FileUploadProps {
  onFilesChange: (files: File[]) => void;
  isTranscribing: boolean;
}

const FileIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
);

const FileUpload: React.FC<FileUploadProps> = ({ onFilesChange, isTranscribing }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (newFiles: FileList | null) => {
    if (newFiles) {
      const oggFiles = Array.from(newFiles).filter(file => file.type === 'audio/ogg' || file.name.endsWith('.ogg'));
      const updatedFiles = [...files, ...oggFiles];
      setFiles(updatedFiles);
      onFilesChange(updatedFiles);
    }
  };

  const handleDragEvents = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  
  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };
  
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    handleDragEvents(e);
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);
    onFilesChange(updatedFiles);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
        <div 
            onDrop={handleDrop} 
            onDragOver={handleDragEvents}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300 ${isDragging ? 'border-blue-400 bg-gray-700' : 'border-gray-600 bg-gray-800 hover:bg-gray-700/50'}`}
        >
            <input
                type="file"
                id="file-upload"
                multiple
                accept="audio/ogg"
                onChange={(e) => handleFileChange(e.target.files)}
                className="hidden"
                disabled={isTranscribing}
            />
            <label htmlFor="file-upload" className="flex flex-col items-center justify-center text-center cursor-pointer">
                <FileIcon className="w-12 h-12 text-gray-400 mb-4"/>
                <p className="mb-2 text-lg text-gray-300">
                    <span className="font-semibold text-blue-400">Click to upload</span> or drag and drop
                </p>
                <p className="text-sm text-gray-500">OGG files only</p>
            </label>
        </div>

        {files.length > 0 && (
            <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-300 mb-2">Selected Files:</h3>
                <ul className="space-y-2 max-h-48 overflow-y-auto pr-2">
                    {files.map((file, index) => (
                        <li key={index} className="flex items-center justify-between bg-gray-700 p-2 rounded-md text-sm">
                            <span className="text-gray-200 truncate" title={file.name}>{file.name}</span>
                            <div className="flex items-center gap-2">
                               <span className="text-gray-400 text-xs">{(file.size / 1024).toFixed(2)} KB</span>
                               <button
                                    onClick={() => handleRemoveFile(index)}
                                    disabled={isTranscribing}
                                    className="text-red-400 hover:text-red-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                                    title="Remove file"
                                >
                                    &times;
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        )}
    </div>
  );
};

export default FileUpload;

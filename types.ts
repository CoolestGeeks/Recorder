
export interface TranscriptionResult {
  filename: string;
  status: 'pending' | 'processing' | 'success' | 'error';
  text: string;
  error?: string;
}

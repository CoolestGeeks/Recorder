
import { GoogleGenAI } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Helper function to convert a File object to a base64 string
const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        // The result includes the data URL prefix (e.g., "data:audio/ogg;base64,"),
        // which needs to be removed.
        const base64Data = reader.result.split(',')[1];
        resolve(base64Data);
      } else {
        resolve(''); // Should not happen with readAsDataURL
      }
    };
    reader.readAsDataURL(file);
  });
  const base64EncodedData = await base64EncodedDataPromise;
  return {
    inlineData: {
      data: base64EncodedData,
      mimeType: file.type,
    },
  };
};

export const transcribeAudio = async (file: File): Promise<string> => {
  if (!file) {
    throw new Error("No file provided for transcription.");
  }

  try {
    const audioPart = await fileToGenerativePart(file);
    const textPart = {
      text: "Transcribe the audio from this file to Persian text. Provide only the transcribed text.",
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      // The `contents` field must be an array of Content objects.
      contents: [{ parts: [audioPart, textPart] }],
    });

    return response.text.trim();
  } catch (error) {
    console.error("Error during transcription:", error);
    if (error instanceof Error) {
        // Try to parse a JSON error message for better readability
        try {
            const errJson = JSON.parse(error.message);
            if (errJson.error && errJson.error.message) {
                return `API Error: ${errJson.error.message}`;
            }
        } catch (e) {
            // Not a JSON message, return the original.
        }
        return `An error occurred during transcription: ${error.message}`;
    }
    return "An unknown error occurred during transcription.";
  }
};

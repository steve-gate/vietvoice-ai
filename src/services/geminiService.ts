import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
export type ReadingStyle = 'Trang trọng' | 'Tâm tình' | 'Truyền cảm' | 'Tin tức';

export interface TTSOptions {
  text: string;
  voice: VoiceName;
  speed: number;
  style: ReadingStyle;
}

export async function generateSpeech(options: TTSOptions): Promise<string | null> {
  const { text, voice, speed, style } = options;
  
  // Construct a prompt that includes style and speed instructions
  const prompt = `Hãy đọc văn bản sau đây với phong cách ${style} và tốc độ ${speed}x: ${text}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Error generating speech:", error);
    return null;
  }
}

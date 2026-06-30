import { GoogleGenAI } from '@google/genai';

const apiKey =
  typeof import.meta !== 'undefined' && 'env' in import.meta
    ? (import.meta.env.VITE_GEMINI_API_KEY ?? process.env.GEMINI_API_KEY)
    : process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error('Missing Gemini API key. Set VITE_GEMINI_API_KEY or GEMINI_API_KEY.');
}

const ai = new GoogleGenAI({ apiKey });

export async function askGemini(promptText: string, model = 'gemini-3.5-flash'): Promise<string> {
  try {
    const interaction = await ai.interactions.create({
      model,
      input: promptText,
    });

    return (interaction.output_text ?? interaction.outputText ?? '').toString();
  } catch (error) {
    console.error('Gemini API Error:', error);
    throw error;
  }
}

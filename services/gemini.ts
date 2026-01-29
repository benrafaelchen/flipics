
import { GoogleGenAI, Modality } from "@google/genai";

/**
 * Generates narration audio for a given text using Gemini TTS.
 */
export const generateNarration = async (text: string, voiceName: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("No API_KEY. Simulating TTS...");
    await new Promise(r => setTimeout(r, 1000));
    return "";
  }

  // Always create a new GoogleGenAI instance right before the call as per guidelines
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this story with feeling: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    // Access .text or part data directly (not as a method)
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return `data:audio/pcm;base64,${base64Audio}`;
    }
    return "";
  } catch (error) {
    console.error("Gemini TTS Error:", error);
    return "";
  }
};

/**
 * Removes the background of an image using Gemini's image editing capabilities.
 * Fixes: Module '"../services/gemini"' has no exported member 'removeBackground'.
 */
export const removeBackground = async (base64Image: string): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("No API_KEY. Simulating background removal...");
    await new Promise(r => setTimeout(r, 2000));
    return base64Image;
  }

  // Always create a new GoogleGenAI instance right before the call
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  let mimeType = 'image/png';
  let data = base64Image;
  
  // Extract base64 data and mime type from data URL if present
  if (base64Image.startsWith('data:')) {
    const parts = base64Image.split(',');
    if (parts.length > 1) {
      const mimeMatch = parts[0].match(/:(.*?);/);
      if (mimeMatch) mimeType = mimeMatch[1];
      data = parts[1];
    }
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: data,
              mimeType: mimeType,
            },
          },
          {
            text: 'Please remove the background of this image. Return only the main subject on a transparent background or a solid neutral one.',
          },
        ],
      },
    });

    // Iterate through all parts to find the image part as per guidelines
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          return `data:${part.inlineData.mimeType};base64,${base64EncodeString}`;
        }
      }
    }
    
    return base64Image;
  } catch (error) {
    console.error("Gemini Image Editing Error:", error);
    return base64Image;
  }
};

/**
 * Helper to play raw PCM data from Gemini.
 * Includes AudioContext resumption, a Gain envelope for smooth fade-in/out,
 * and a simple Delay node to simulate a "reverb" space.
 */
export async function playRawPcm(base64: string, sampleRate: number = 24000) {
  if (!base64) return null;
  const dataPart = base64.includes(',') ? base64.split(',')[1] : base64;
  
  // Manual decoding implementation as per guidelines
  const binaryString = atob(dataPart);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });
  
  if (ctx.state === 'suspended') {
    await ctx.resume().catch(e => console.warn("AudioContext resume failed:", e));
  }

  const dataInt16 = new Int16Array(bytes.buffer);
  const buffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  // 1. Gain Node for Fade In/Out
  const gainNode = ctx.createGain();
  const duration = buffer.duration;
  const fadeTime = 0.4; // 400ms fade for smoother feel

  gainNode.gain.setValueAtTime(0, ctx.currentTime);
  gainNode.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeTime);
  gainNode.gain.setValueAtTime(1, ctx.currentTime + duration - fadeTime);
  gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);

  // 2. Simple Delay Node to simulate Reverb/Space
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.05; // 50ms delay
  const feedback = ctx.createGain();
  feedback.gain.value = 0.3; // Low feedback for a clean "room" feel

  source.connect(gainNode);
  
  // Create the reverb tail
  gainNode.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  
  // Connect both dry and wet to destination
  gainNode.connect(ctx.destination);
  delay.connect(ctx.destination);
  
  source.start();
  return { source, ctx, gainNode };
}

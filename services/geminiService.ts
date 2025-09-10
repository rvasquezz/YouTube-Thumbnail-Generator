import { GoogleGenAI, Modality } from "@google/genai";
import type { ImageState } from '../types';

// As per guidelines, API key is obtained exclusively from environment variables.
const ai = new GoogleGenAI({ apiKey:  process.env.API_KEY });
// 
// AIzaSyCg108_kNaBpqkK53U6G6KVhgkP1DeN1mo
/**
 * Generates an image based on a text prompt.
 * @param prompt The text prompt to generate the image from.
 * @returns A promise that resolves to the generated image state.
 */
export const generateImageFromPrompt = async (prompt: string): Promise<ImageState> => {
  // Use 'imagen-4.0-generate-001' for image generation tasks.
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: prompt,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/jpeg',
      aspectRatio: '16:9', // For a video thumbnail aspect ratio
    },
  });

  const generatedImage = response.generatedImages[0];
  if (!generatedImage?.image?.imageBytes) {
    throw new Error("Image generation failed, no image bytes returned.");
  }

  const base64ImageBytes: string = generatedImage.image.imageBytes;
  const mimeType = generatedImage.image.mimeType || 'image/jpeg';
  
  return { base64: base64ImageBytes, mimeType };
};

export const MAX_EDIT_RETRIES = 5;

/**
 * Edits an existing image using a text prompt. Retries up to 5 times on failure.
 * @param image The current image state.
 * @param prompt The text prompt describing the edit.
 * @param onProgress A callback to report the current attempt number.
 * @returns A promise that resolves to the edited image state.
 */
export const editImageWithPrompt = async (image: ImageState, prompt:string, onProgress?: (attempt: number) => void): Promise<ImageState> => {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_EDIT_RETRIES; attempt++) {
        onProgress?.(attempt);
        try {
            const imagePart = {
                inlineData: {
                  data: image.base64,
                  mimeType: image.mimeType,
                },
            };

            const textPart = {
                text: prompt,
            };

            // Use 'gemini-2.5-flash-image-preview' for image editing tasks.
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image-preview',
                contents: {
                    parts: [imagePart, textPart],
                },
                config: {
                    // Must include both Modality.IMAGE and Modality.TEXT for this model.
                    responseModalities: [Modality.IMAGE, Modality.TEXT],
                },
            });

            // Iterate through response parts to find the edited image data.
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    // Success, return the image
                    return {
                        base64: part.inlineData.data,
                        mimeType: part.inlineData.mimeType,
                    };
                }
            }
            
            // This is a specific kind of failure where the API succeeded but didn't return an image.
            throw new Error("The AI did not return an edited image.");

        } catch (error) {
            let errorMessage = "An unknown error occurred";
            if (error instanceof Error) {
                errorMessage = error.message;
            } else {
                errorMessage = String(error);
            }

            // Attempt to parse the error message as it might be a JSON string from the API
            try {
                const parsed = JSON.parse(errorMessage);
                if (parsed.error && parsed.error.message) {
                    errorMessage = parsed.error.message;
                }
            } catch (e) {
                // Not a JSON string, do nothing and keep the original message.
            }
            
            lastError = new Error(errorMessage);
            console.error(`Edit image attempt ${attempt} of ${MAX_EDIT_RETRIES} failed: ${lastError.message}`);
            if (attempt < MAX_EDIT_RETRIES) {
                // Wait for a second before the next attempt
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
    }
    
    // If all retries failed, throw the last known error.
    throw new Error(`Failed to edit image after ${MAX_EDIT_RETRIES} attempts. Last error: ${lastError?.message}`);
};

/**
 * Suggests a creative edit prompt for an image.
 * @param image The image to get a suggestion for.
 * @returns A promise that resolves to a string prompt suggestion.
 */
export const suggestEditPromptForImage = async (image: ImageState): Promise<string> => {
    const imagePart = {
        inlineData: {
          data: image.base64,
          mimeType: image.mimeType,
        },
    };

    const textPart = {
        text: "Analiza esta imagen y sugiere una edición creativa para convertirla en una miniatura más atractiva. Proporciona solo el texto del prompt para la edición, en español, sin texto adicional ni explicaciones.",
    };

    // Use 'gemini-2.5-flash-image-preview' (nano-banana) to generate suggestions.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts: [imagePart, textPart] },
        config: {
            // Must include both Modality.IMAGE and Modality.TEXT for this model.
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    // The model might return both text and an (unwanted) image. Iterate to find the text.
    for (const part of response.candidates[0].content.parts) {
        if (part.text) {
            const suggestion = part.text.trim();
            if (suggestion) {
                // Clean up potential markdown or quotes from the model's response.
                return suggestion.replace(/^```(json)?\s*|```\s*$/g, '').replace(/^["']|["']$/g, '').trim();
            }
        }
    }
    
    throw new Error("Could not get a suggestion from the AI.");
};
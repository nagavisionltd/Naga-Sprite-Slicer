import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisMetadata } from "../types";

const processApiKey = process.env.API_KEY || '';

const getAI = () => new GoogleGenAI({ apiKey: processApiKey });

export const analyzeSpriteMetadata = async (base64Image: string): Promise<AnalysisMetadata> => {
  if (!processApiKey) {
    throw new Error("API Key is missing. Please check your environment variables.");
  }

  const ai = getAI();
  const modelId = "gemini-3-pro-preview";

  const prompt = `
    Analyze this sprite sheet image.
    1. Identify the background color. If it is transparent (checkerboard or alpha 0), return "transparent". If it is a solid color (like grey, black, magenta), return the approximate HEX code (e.g., "#808080").
    2. Suggest a short, descriptive name for the sprite sheet (e.g., "Warrior Walk Cycle", "Explosion VFX").
    3. Provide a brief description of the content.
    
    Return a JSON object with keys: "backgroundColor", "name", "description".
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Image
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            backgroundColor: { type: Type.STRING, description: "The background color hex code or 'transparent'" },
            name: { type: Type.STRING, description: "A suggested name for the sprite sheet" },
            description: { type: Type.STRING, description: "A brief description" }
          },
          required: ["backgroundColor", "name", "description"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    return JSON.parse(text) as AnalysisMetadata;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Fallback if AI fails
    return {
      backgroundColor: "transparent",
      name: "Unknown Sprite",
      description: "Analysis failed, using default detection."
    };
  }
};

export const generatePythonScript = (filename: string, suggestedBgColor: string = "transparent"): string => {
  return `import cv2
import numpy as np
import json
import os

def process_sprite_sheet(image_path, output_dir):
    print(f"Processing {image_path}...")
    
    # Load image
    # IMREAD_UNCHANGED includes alpha channel if present
    img = cv2.imread(image_path, cv2.IMREAD_UNCHANGED)
    if img is None:
        print(f"Error: Could not load image {image_path}")
        return

    # Create output directory
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    # Determine Mask
    # If image has alpha channel, use it
    if img.shape[2] == 4:
        # Check if it's actually used (not all 255)
        alpha = img[:, :, 3]
        if np.min(alpha) < 255:
            print("Detected transparent alpha channel.")
            _, thresh = cv2.threshold(alpha, 10, 255, cv2.THRESH_BINARY)
        else:
            # Alpha exists but is full opaque, fallback to color keying
            print("Alpha channel is opaque. Attempting color keying.")
            top_left = img[0, 0][:3]
            print(f"Using top-left pixel {top_left} as background color.")
            
            # Create mask where pixels != top_left
            # Calculate distance
            diff = np.abs(img[:, :, :3].astype(int) - top_left.astype(int))
            mask = np.any(diff > 10, axis=2).astype(np.uint8) * 255
            thresh = mask
    else:
        # No alpha, use color keying (Top-Left pixel assumption)
        top_left = img[0, 0]
        print(f"No alpha channel. Using top-left pixel {top_left} as background color.")
        
        diff = np.abs(img.astype(int) - top_left.astype(int))
        # Pixels that differ significantly from background
        mask = np.any(diff > 10, axis=2).astype(np.uint8) * 255
        thresh = mask

    # Morphological operations to close small gaps inside sprites
    kernel = np.ones((3,3), np.uint8)
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

    # Find contours
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    frames = []
    print(f"Found {len(contours)} potential regions.")

    sprite_count = 0
    for i, cnt in enumerate(contours):
        x, y, w, h = cv2.boundingRect(cnt)
        
        # Filter tiny noise
        if w < 4 or h < 4:
            continue
            
        # Extract sprite
        sprite = img[y:y+h, x:x+w]
        
        sprite_filename = f"frame_{sprite_count}.png"
        cv2.imwrite(os.path.join(output_dir, sprite_filename), sprite)
        
        frames.append({
            "id": sprite_count,
            "file": sprite_filename,
            "x": int(x), "y": int(y), "width": int(w), "height": int(h)
        })
        sprite_count += 1

    # Save JSON metadata
    json_path = os.path.join(output_dir, "sprites.json")
    with open(json_path, 'w') as f:
        json.dump(frames, f, indent=2)
        
    print(f"Successfully saved {sprite_count} sprites to {output_dir}/")

if __name__ == "__main__":
    process_sprite_sheet("${filename}", "output_sprites")
`;
};

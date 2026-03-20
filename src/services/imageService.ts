import { GoogleGenAI } from "@google/genai";

export async function generateScoutImage() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: 'A circular scouting logo. At the top, the text "PRESENÇA DE MEMBROS" in white. At the bottom, a blue ribbon with the text "ESCOTEIROS" in white. In the center, a large golden fleur-de-lis. Below the fleur-de-lis, a green scouting neckerchief tied in a knot. The background of the circle has vertical stripes of blue, white, and red (like the French flag). At the very bottom, below the ribbon, three small golden stars. Professional, clean, and symbolic vector style.',
        },
      ],
    },
    config: {
      imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
      }
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}

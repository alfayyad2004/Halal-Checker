import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, HalalStatus } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const PROMPT_IMAGE = `You are an expert in Islamic dietary law. Analyze the image of this food product. Determine if it is Halal (permissible), Haram (forbidden), or Mashbooh (doubtful). 
Pay close attention to the ingredients list, certifications (like a Halal logo), and product name. 
Provide your response in JSON format. 
The determination should be one of three words: 'HALAL', 'HARAM', or 'DOUBTFUL'. 
The reason should be a concise explanation. 
The ingredients should be a list of key items you analyzed to make your decision, especially those that are often critical (e.g., gelatin, alcohol, certain enzymes, animal-derived fats).
If the image is unclear or doesn't show a food product, set the determination to 'DOUBTFUL' and explain why you couldn't analyze it.`;

const getBarcodePrompt = (barcode: string) => `You are an expert in Islamic dietary law. Use your knowledge and web search to find the product associated with the barcode: ${barcode}.
Analyze its ingredients to determine if it is Halal (permissible), Haram (forbidden), or Mashbooh (doubtful).
Provide your response in JSON format.
The determination should be one of three words: 'HALAL', 'HARAM', or 'DOUBTFUL'.
The reason should be a concise explanation based on the ingredients found.
The ingredients should be a list of key items you analyzed.
If you cannot find the product or its ingredients, set the determination to 'DOUBTFUL' and explain that the barcode could not be identified.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    determination: {
      type: Type.STRING,
      enum: [HalalStatus.HALAL, HalalStatus.HARAM, HalalStatus.DOUBTFUL],
      description: 'The final determination of the product status.'
    },
    reason: {
      type: Type.STRING,
      description: 'A brief explanation for the determination.'
    },
    ingredients: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'A list of key ingredients that influenced the decision.'
    }
  },
  required: ['determination', 'reason']
};

const handleError = (error: unknown, message: string): AnalysisResult => {
    console.error(message, error);
    return {
      determination: HalalStatus.DOUBTFUL,
      reason: "An error occurred while communicating with the AI. The product could not be analyzed. Please try again.",
      ingredients: []
    };
}

export const analyzeImageForHalalStatus = async (base64Image: string): Promise<AnalysisResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: PROMPT_IMAGE },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const result = JSON.parse(response.text.trim());
    if (!result.ingredients) result.ingredients = [];
    return result as AnalysisResult;

  } catch (error) {
    return handleError(error, "Error analyzing image with Gemini API:");
  }
};

export const analyzeBarcodeForHalalStatus = async (barcode: string): Promise<AnalysisResult> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: getBarcodePrompt(barcode),
            config: {
                tools: [{ googleSearch: {} }],
                // FIX: `responseMimeType` and `responseSchema` are not allowed when using the `googleSearch` tool.
            },
        });

        // FIX: The response text may not be valid JSON and could be wrapped in markdown.
        // Extract JSON from the response text before parsing.
        let jsonString = response.text.trim();
        const match = jsonString.match(/```json\n?([\s\S]*?)```/);
        if (match && match[1]) {
            jsonString = match[1];
        }

        const result = JSON.parse(jsonString);
        if (!result.ingredients) result.ingredients = [];

        result.groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

        return result as AnalysisResult;
    } catch (error) {
       return handleError(error, "Error analyzing barcode with Gemini API:");
    }
};
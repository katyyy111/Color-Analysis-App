import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { ColorResult } from "@/types/quiz";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      quizAnswers,
      calculatedVector,
      seasonalRankings,
      colorSamples,
      frontFacingImageBase64,
    } = body;
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            season: { type: SchemaType.STRING },
            palette: {type: SchemaType.ARRAY, items: { type: SchemaType.STRING }},
            confidenceScore: { type: SchemaType.STRING },
            primaryAttribute: { type: SchemaType.STRING },
            secondaryAttribute: { type: SchemaType.STRING },
            vectorScores: {
              type: SchemaType.OBJECT,
              properties: {
                temperature: { type: SchemaType.NUMBER },
                value: { type: SchemaType.NUMBER },
                chroma: { type: SchemaType.NUMBER },
              },
              required: ["temperature", "value", "chroma"],
            },
            topSeasons: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.STRING },
            },
            explanation: {
              type: SchemaType.STRING,
            },
            suggestions: {
              type: SchemaType.OBJECT,
              properties: {
                clothes: {
                  type: SchemaType.OBJECT,
                  properties: {
                    description: { type: SchemaType.STRING },
                    colors: {
                      type: SchemaType.ARRAY,
                      items: { type: SchemaType.STRING },
                    },
                  },
                  required: ["description", "colors"],
                },
                hair: {
                  type: SchemaType.OBJECT,
                  properties: {
                    description: { type: SchemaType.STRING },
                    colors: {
                      type: SchemaType.ARRAY,
                      items: { type: SchemaType.STRING },
                    },
                  },
                  required: ["description", "colors"],
                },
                makeup: {
                  type: SchemaType.OBJECT,
                  properties: {
                    description: { type: SchemaType.STRING },
                    colors: {
                      type: SchemaType.ARRAY,
                      items: { type: SchemaType.STRING },
                    },
                  },
                  required: ["description", "colors"],
                },
              },
              required: ["clothes", "hair", "makeup"],
            },
          },
          required: [
            "season",
            "palette",
            "confidenceScore",
            "primaryAttribute",
            "secondaryAttribute",
            "vectorScores",
            "topSeasons",
            "explanation",
            "suggestions",
          ],
        },
      },
    });

    const prompt = `
You are an expert 12-season personal color analyst. Your job is to determine the user's exact color season by combining three sources of evidence:
1. Their front-facing portrait photo (attached).
2. Their extracted HEX color samples from 5 photo steps.
3. Their quiz answers, calculated score vector, and preliminary seasonal rankings.

### VALID 12 SEASONS (Choose ONLY from this list)
- Spring: Light Spring, Warm Spring, Bright Spring
- Summer: Light Summer, Cool Summer, Soft Summer
- Autumn: Warm Autumn, Deep Autumn, Soft Autumn
- Winter: Cool Winter, Deep Winter, Bright Winter

### VALID ATTRIBUTES (For primaryAttribute and secondaryAttribute)
Choose ONLY from: "Light", "Deep", "Warm", "Cool", "Bright", "Soft".

### SCORING AXIS DEFINITIONS
- temperature: positive (+) = Warm, negative (-) = Cool
- value: positive (+) = Light, negative (-) = Deep
- chroma: positive (+) = Bright/Clear, negative (-) = Soft/Muted

### INPUT DATA

1. PRELIMINARY QUIZ VECTOR SCORES:
${JSON.stringify(calculatedVector, null, 2)}

2. PRELIMINARY SEASONAL RANKINGS (based on quiz affinities):
${JSON.stringify(seasonalRankings, null, 2)}

3. QUIZ ANSWERS (question index -> selected option ID):
${JSON.stringify(quizAnswers, null, 2)}

4. EXTRACTED HEX COLOR SAMPLES BY PHOTO STEP:
(Step 0: Full Face Portrait including background_neutral for white-balance reference; Step 1: Iris Macro Detail; Step 2: Inner Wrist & Veins; Step 3: Lips, Jawline, Neck & Freckles; Step 4: Hair Roots & Scalp)
${JSON.stringify(colorSamples, null, 2)}

### ANALYSIS INSTRUCTIONS
1. White-Balance Check: Look at the "background_neutral" HEX sample (if present) and the attached front-facing photo to judge if the room lighting adds a warm (yellow) or cool (blue) cast. Mentally compensate for lighting bias when evaluating skin HEX values.
2. Visual Verification: Inspect the attached front-facing photo to evaluate natural contrast between skin, eyes, and hair, skin undertone, and overall clarity vs. softness.
3. Cross-Check & Calibrate: Compare the visual evidence and HEX samples against the quiz vector and rankings. Adjust the final "vectorScores" (temperature, value, chroma) if the photo and HEX samples reveal traits the user misjudged in the quiz.
4. Select the Final Result:
   - "season": The single best-matching season from the 12 valid seasons.
   - "palette": An array of 6 HEX color strings that best would fit the user's season, best recommended for clothing, hair, and makeup.
   - "confidenceScore": A clear percentage string (e.g., "88%") reflecting how strongly the photo, HEX samples, and quiz agree.
   - "primaryAttribute": The most dominant trait of the user's coloring.
   - "secondaryAttribute": The second most important trait that narrows down their exact season.
   - "vectorScores": Your final calibrated numbers for temperature, value, and chroma (rounded to 2 decimal places).
   - "topSeasons": An array of the top 3 matching seasons in order of likelihood, starting with the chosen "season".
   - "explanation": One cohesive, easy-to-read paragraph explaining why this season fits, referencing specific observations from their photo, HEX samples (like skin, eyes, veins, or hair), and quiz answers.
   - "suggestions": Practical, specific color recommendations for "clothes", "hair", and "makeup" tailored to their season (include a brief description and 3 HEX color suggestions for each category).
Return ONLY valid JSON matching the required response schema.
`;

    const imagePart = {
      inlineData: {
        data: frontFacingImageBase64.split(",")[1] || frontFacingImageBase64,
        mimeType: "image/jpeg",
      },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const responseText = result.response.text();

    const colorResult: ColorResult = JSON.parse(responseText);
    return NextResponse.json(colorResult);
  } catch (error) {
    console.error("Error when parsing API analysis:", error);
    return NextResponse.json(
      { error: "An error occurred during the analysis." },
      { status: 500 },
    );
  }
}

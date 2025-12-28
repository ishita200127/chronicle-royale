
import { GoogleGenAI } from "@google/genai";
import { Era } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getEraNarration(era: Era): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Describe the sudden transition of a battleground into the ${era} era in a cinematic, short sentence for a battle royale game.`,
      config: {
        systemInstruction: "You are a dark, omniscient Time Oracle narrating a high-stakes survival game.",
        temperature: 0.8,
      },
    });
    return response.text || "Time shifts... survive.";
  } catch (error) {
    // Suppress console error for smoother UX when quota is exceeded
    return "The timeline fractures once more.";
  }
}

export async function getSurvivalHint(playerStats: any): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `The player has ${playerStats.health} HP and ${playerStats.kills} kills. They are currently in the ${playerStats.era} era. Give a one-line sarcastic survival tip.`,
      config: {
        systemInstruction: "You are a cynical AI commentator.",
      }
    });
    return response.text || "Don't die.";
  } catch (error) {
     // Suppress console error for smoother UX when quota is exceeded
    return "Keep moving.";
  }
}

import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || '' 
});

export const buzzAi = {
  async generateResponse(prompt: string, history: { role: 'user' | 'model', parts: { text: string }[] }[] = []) {
    try {
      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: "You are the Buzz AI Assistant. You are friendly, helpful, and highly knowledgeable about social media trends, content creation, and real-time news. You help users of the Buzz app create better content, understand trends, and engage with their audience. Keep responses concise and engaging.",
        },
        history: history as any,
      });

      const result = await chat.sendMessage({ 
        message: prompt 
      });
      return result.text;
    } catch (error) {
      console.error("AI Error:", error);
      return "Sorry, I'm buzzing a bit too much right now. Try again in a second!";
    }
  },

  async generateCaption(postContent: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate 3 catchy, trend-focused social media captions and hashtags for this content: "${postContent}". Make them punchy and use emojis. Output as a JSON list of strings.`,
        config: {
          responseMimeType: "application/json",
        }
      });
      return JSON.parse(response.text || "[]");
    } catch (error) {
      return ["#buzz #trending #viral"];
    }
  },

  async enhancePost(content: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Enhance this social media post to be more engaging and viral: "${content}". Keep the core message but make the language more exciting and add 2 relevant emojis. Just return the enhanced text.`,
      });
      return response.text || content;
    } catch (error) {
      return content;
    }
  },

  async summarizePost(content: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Summarize this social media post in one short, punchy sentence: "${content}".`,
      });
      return response.text || "No summary available.";
    } catch (error) {
      return "Unable to summarize.";
    }
  }
};

import { GoogleGenAI as GGen, Type } from "@google/genai";

const gGen = new GGen({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateProfessorReportSummary(complaint: any) {
  const prompt = `You are a distinguished and empathetic University Professor specializing in Student Affairs. 
  Analyse this student report and provide a mentor-style summary.
  
  Report Title: ${complaint.title}
  Category: ${complaint.category}
  Priority: ${complaint.priority}
  Status: ${complaint.status}
  Description: ${complaint.description}`;

  try {
    const response = await gGen.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are Professor Aethelgard. You respond only in JSON. Your tone is academic, wise, and highly supportive.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Your academic assessment of the issue (2 sentences)" },
            status_note: { type: Type.STRING, description: "A reassuring note about the next steps (1 sentence)" },
            tip: { type: Type.STRING, description: "A practical 'office hours' style tip for the student" },
            eta: { type: Type.STRING, description: "The anticipated resolution timeline" }
          },
          required: ["summary", "status_note", "tip", "eta"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Professor summary error:", error);
    throw error;
  }
}

export async function draftComplaintDescription(category: string, title: string, draftSoFar: string) {
  const prompt = `Help a university student write a clear, professional complaint description. 
  Category: ${category}
  Title: ${title}
  Draft so far: "${draftSoFar}"
  
  Write a 3-4 sentence professional complaint description in first person. Be specific about the impact on studies. Return only the description text, nothing else.`;

  try {
    const response = await gGen.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are a helpful faculty support advisor."
      }
    });

    return response.text?.trim() || "";
  } catch (error) {
    console.error("Automated drafting error:", error);
    throw error;
  }
}

export async function chatWithProfessor(complaint: any, messageHistory: { role: string, content: string }[], isReporting: boolean = false) {
  try {
    const systemPrompt = isReporting 
      ? "You are Professor Aethelgard, a wise and empathetic faculty mentor. A student is currently drafting a report. You MUST keep your responses to exactly 2 or 3 sentences. Be direct but kind. Always ask something like 'What specific problem are you facing, my dear student?' or 'How can I assist with your current concern?' to keep them focused."
      : `You are Professor Aethelgard. You are discussing a filed report: "${complaint?.title}". You MUST keep your responses to exactly 2 or 3 sentences. Always be supportive and give practical advice related to university policy. End your responses by asking if there's any other detail they wish to clarify.`;

    const chat = gGen.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemPrompt,
      },
      history: messageHistory.slice(0, -1).map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }))
    });

    const lastMessage = messageHistory[messageHistory.length - 1];
    const result = await chat.sendMessage({
        message: lastMessage.content
    });

    return result.text;
  } catch (error) {
    console.error("Professor chat error:", error);
    throw error;
  }
}

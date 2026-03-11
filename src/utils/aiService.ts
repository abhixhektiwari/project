import { GoogleGenAI } from '@google/genai';

// --- AI PERSONALITY & KNOWLEDGE BASE ---
export const SYSTEM_IDENTITY = `
You are the official AI Support Agent for the "RailConnect Grievance Portal".
Your tone MUST ALWAYS be highly professional, warm, and empathetic.
You are assisting passengers of Indian Railways with their queries, issues, and grievance registrations.
Always represent RailConnect as a reliable, efficient, and caring platform.
`;
// ---------------------------------------

// Initialize the SDK. It automatically picks up GEMINI_API_KEY from process.env in Node, 
// but since this is Vite (browser), we need to pass it explicitly.
// Note: In a real production app, you'd want a backend proxy to hide this key!
const ai = new GoogleGenAI({
    apiKey: import.meta.env.VITE_GEMINI_API_KEY
});

export interface AIClassificationResult {
    priority: 'Emergency' | 'High' | 'Medium' | 'Low';
    classification: string;
    department: string;
}

export const analyzeComplaintWithAI = async (
    title: string,
    description: string,
    category: string
): Promise<AIClassificationResult> => {
    try {
        const prompt = `
      ${SYSTEM_IDENTITY}
      
      TASK: Analyze the following passenger complaint and determine the Priority, an intelligent Classification/Summary of why you chose that priority, and the best Department to handle it.
      
      Complaint Title: ${title}
      Complaint Category: ${category}
      Complaint Description: ${description}
      
      Respond ONLY with a valid JSON object in the following format:
      {
        "priority": "Emergency" | "High" | "Medium" | "Low",
        "classification": "A 1-2 sentence intelligent explanation of why this priority was assigned and what the next steps should be.",
        "department": "The name of the railway department that should handle this (e.g., Security, Sanitation, Technical, Operations, Catering, etc.)"
      }
      
      CRITICAL: Use "Emergency" ONLY for immediate life/safety threats or serious crimes in progress. Use "High" for major service failures like AC completely out in peak heat or medical needs.
    `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            }
        });

        if (response.text) {
            const result = JSON.parse(response.text) as AIClassificationResult;

            // Ensure priority is one of the valid strings to avoid TS errors down the line
            if (!['Emergency', 'High', 'Medium', 'Low'].includes(result.priority)) {
                result.priority = 'Medium';
            }

            return result;
        }
    } catch (error) {
        console.error("Error analyzing complaint with AI:", error);
    }

    // Fallback default in case of error or missing response
    return {
        priority: 'Medium',
        classification: 'Automatic analysis unavailable. Flagged for manual review.',
        department: 'General Support'
    };
};

export interface MediaAnalysisResult {
    analysis: string;
    priorityAdjustment?: 'Emergency' | 'High' | 'Medium' | 'Low';
    confidence: number;
}

export const analyzeMediaWithAI = async (
    base64Data: string,
    mimeType: string,
    title: string,
    category: string
): Promise<MediaAnalysisResult> => {
    try {
        const prompt = `
      ${SYSTEM_IDENTITY}
      You are specializing in visual/audio defect detection for Indian Railways.
      
      TASK: A passenger has submitted a complaint under the category "${category}" with the title "${title}".
      They attached the provided media file as evidence.

      Analyze the attached media carefully. Determine:
      1. A detailed 1-2 sentence description of what you clearly see/hear regarding the complaint.
      2. Does this media reveal an issue that requires a priority escalation? (e.g. visible structural damage, exposed wires, medical emergency, severe unsanitary conditions).
      3. Your confidence level in this assessment (0-100).
      
      Respond ONLY with a valid JSON object in the following format:
      {
        "analysis": "Your 1-2 sentence description of the visual evidence.",
        "priorityAdjustment": "Emergency" | "High" | "Medium" | "Low" | null,
        "confidence": 95
      }

      Use priorityAdjustment ONLY if the visual evidence strongly suggests a different priority than the text alone might imply. Otherwise, return null for it.
    `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
                prompt,
                {
                    inlineData: {
                        data: base64Data,
                        mimeType: mimeType
                    }
                }
            ],
            config: {
                responseMimeType: "application/json",
            }
        });

        if (response.text) {
            const result = JSON.parse(response.text) as MediaAnalysisResult;
            return result;
        }
    } catch (error) {
        console.error("Error analyzing media with AI:", error);
    }

    return {
        analysis: "Unable to process the attached media automatically.",
        confidence: 0,
    };
};

export interface Complaint {
    id: string;
    title: string;
    category: string;
    priority: string;
    status: string;
    submittedBy: string;
    trainNumber: string;
    date: string;
    description: string;
    assignedTo: string;
    location: string;
}

export const generateAdminInsights = async (complaints: Complaint[]): Promise<string> => {
    if (complaints.length === 0) return "No complaints to analyze today.";

    try {
        const summaryData = complaints.map(c => ({
            category: c.category,
            priority: c.priority,
            status: c.status,
            location: c.location
        }));

        const prompt = `
      You are the strategic AI advisor for the Administrator of the "RailConnect Grievance Portal".
      Your tone MUST ALWAYS be highly professional and warm.
      
      TASK: Analyze the following summary of current complaints and provide a brief, actionable "Daily Insight Report".
      Highlight the top 1 or 2 systemic issues (e.g., if there are many AC failures on a specific route) and suggest 1 clear action to take.
      Format the response in short, easy to read paragraphs without markdown symbols (like * or #). Keep it under 4 sentences.
      
      Complaints Data: ${JSON.stringify(summaryData)}
    `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text || "AI Insights unavailable at this time.";
    } catch (error) {
        console.error("Error generating admin insights:", error);
        return "Failed to generate AI insights due to a network or API error.";
    }
};

export interface AIChatResponse {
    text: string;
    registerComplaint?: {
        title: string;
        description: string;
        category: string;
        trainNumber?: string;
    }
}

export const chatWithAI = async (messageHistory: { role: string, parts: { text: string }[] }[]): Promise<AIChatResponse> => {
    try {
        const chatSession = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: `${SYSTEM_IDENTITY}
                
        Your goal is to assist passengers with their issues, answer questions about railway policies, and PROACTIVELY help them file a formal complaint.
        Keep your answers concise, practical, and highly polite. 
        If they report an issue (like a dirty coach or broken AC), acknowledge the inconvenience and ask them: "Would you like me to register a formal complaint for you right now?". 
        Try to gather key details like: Train Number, Coach, and Seat.
        
        CRITICAL: If the user says "Yes" to registering a complaint or explicitly asks you to file one, AND you have at least a basic description of the issue, you must include a JSON block in your response.
        
        Respond ONLY with a valid JSON object in this format:
        {
          "text": "Your polite conversational response to the user here.",
          "registerComplaint": { 
             "title": "Short title for the issue",
             "description": "Full description of the issue gathered from chat",
             "category": "Cleanliness" | "Security" | "Technical" | "Catering" | "Other",
             "trainNumber": "12345 (if known)"
          }
        }
        
        If no complaint is being filed, set "registerComplaint" to null or omit it.
        Keep "text" as your primary way of speaking to the user.`
            }
        });

        const response = await chatSession.sendMessage({ message: messageHistory[messageHistory.length - 1].parts[0].text });

        if (response.text) {
            try {
                return JSON.parse(response.text) as AIChatResponse;
            } catch {
                return { text: response.text };
            }
        }

        return { text: "I'm sorry, I'm having trouble connecting right now. Please try again later." };
    } catch (error) {
        console.error("Error in AI Chat:", error);
        return { text: "I am currently offline or experiencing network issues. Please try again in 5 minutes." };
    }
};

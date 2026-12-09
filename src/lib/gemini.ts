import { GoogleGenAI } from '@google/genai';

let genAI: GoogleGenAI | null = null;

function getCredentials() {
  const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (json) {
    try {
      return JSON.parse(json);
    } catch (e) {
      console.error('Failed to parse GOOGLE_SERVICE_ACCOUNT_JSON:', e);
    }
  }
  return undefined;
}

export function getClient(): GoogleGenAI {
  if (!genAI) {
    const isVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI === 'true';
    if (isVertex) {
      const project = process.env.GOOGLE_CLOUD_PROJECT;
      const location = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';
      const creds = getCredentials();
      
      genAI = new GoogleGenAI({
        vertexai: true,
        project,
        location,
        ...(creds ? { googleAuthOptions: { credentials: creds } } : {}),
      });
    } else {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.includes('REPLACE_WITH_YOUR')) {
        throw new Error('GEMINI_API_KEY is not set correctly in env');
      }
      genAI = new GoogleGenAI({ apiKey });
    }
  }
  return genAI;
}

export const GEMINI_MODEL = 'gemini-2.5-flash';

// Shared by the chat screen (browser) and the chat route (server), so the browser never imports server code.
export const MAX_QUESTION = 500;
export const MAX_TURNS = 12;
export type ChatMessage = { role: "user" | "assistant"; content: string };

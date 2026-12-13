import type { ZodType } from "zod";

export interface AIJsonGenerationOptions<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: ZodType<T>;
  maxRetries?: number;
  temperature?: number;
}

export interface AIChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AIProvider {
  readonly name: string;
  isConfigured(): boolean;
  generateStructuredJson<T>(options: AIJsonGenerationOptions<T>): Promise<T>;
  generateText(options: {
    systemPrompt: string;
    messages: AIChatMessage[];
    temperature?: number;
  }): Promise<string>;
}

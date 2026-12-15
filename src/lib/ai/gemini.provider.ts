import { GoogleGenAI, type ContentListUnion } from "@google/genai";
import { getGeminiModelName } from "@/config/env";
import type { AIChatMessage, AIImageInput, AIJsonGenerationOptions, AIProvider } from "./provider";

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

function isRetiredModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.toLowerCase().includes("no longer available")
  );
}

export class GeminiAIProvider implements AIProvider {
  readonly name = "google-gemini";
  private readonly apiKey: string;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    this.apiKey = apiKey ?? process.env.GEMINI_API_KEY?.trim() ?? "";
    this.model = model ?? getGeminiModelName();
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  private getClient(): GoogleGenAI {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in environment variables.");
    }
    return new GoogleGenAI({ apiKey: this.apiKey });
  }

  private buildContents(prompt: string, images?: AIImageInput[]): ContentListUnion {
    if (!images || images.length === 0) {
      return prompt;
    }
    return [
      {
        role: "user",
        parts: [
          { text: prompt },
          ...images.map((img) => ({
            inlineData: {
              mimeType: img.mimeType,
              data: img.dataBase64,
            },
          })),
        ],
      },
    ];
  }

  private async generateWithFallback(
    client: GoogleGenAI,
    contents: ContentListUnion,
    config: {
      systemInstruction: string;
      responseMimeType?: string;
      temperature?: number;
    }
  ) {
    try {
      return await client.models.generateContent({
        model: this.model,
        contents,
        config,
      });
    } catch (err) {
      if (this.model !== FALLBACK_GEMINI_MODEL && isRetiredModelError(err)) {
        console.warn(
          `[gemini.provider] Model "${this.model}" unavailable; falling back to "${FALLBACK_GEMINI_MODEL}".`
        );
        this.model = FALLBACK_GEMINI_MODEL;
        return await client.models.generateContent({
          model: this.model,
          contents,
          config,
        });
      }
      throw err;
    }
  }

  async generateStructuredJson<T>(options: AIJsonGenerationOptions<T>): Promise<T> {
    const client = this.getClient();
    const maxRetries = options.maxRetries ?? 2;
    let lastError = "Unknown validation error";
    let promptToSend = options.userPrompt;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const response = await this.generateWithFallback(
        client,
        this.buildContents(promptToSend, options.images),
        {
          systemInstruction: options.systemPrompt,
          responseMimeType: "application/json",
          temperature: options.temperature ?? 0.3,
        }
      );

      const rawText = response.text ?? "";
      try {
        const cleaned = extractJsonString(rawText);
        const parsedJson = JSON.parse(cleaned);
        const validated = options.schema.safeParse(parsedJson);
        if (validated.success) {
          return validated.data;
        }
        lastError = validated.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .slice(0, 12)
          .join("; ");
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Invalid JSON response";
      }

      promptToSend = `${options.userPrompt}\n\nIMPORTANT CORRECTION FROM PREVIOUS ATTEMPT:\nYour previous JSON response failed schema validation with:\n${lastError}\nPlease return ONLY valid JSON strictly conforming to the required schema.`;
    }

    throw new Error(`Gemini failed to produce valid structured JSON after retries: ${lastError}`);
  }

  async generateText(options: {
    systemPrompt: string;
    messages: AIChatMessage[];
    temperature?: number;
  }): Promise<string> {
    const client = this.getClient();
    const transcript = options.messages
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
      .join("\n\n");

    const response = await this.generateWithFallback(client, transcript, {
      systemInstruction: options.systemPrompt,
      temperature: options.temperature ?? 0.4,
    });

    return response.text?.trim() || "I could not generate a response right now.";
  }
}

export function getAIProvider(): AIProvider {
  return new GeminiAIProvider();
}

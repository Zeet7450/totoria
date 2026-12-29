export type OrganicMethod = 'KOMPOSTER' | 'BIOPORI' | 'MAGGOT';

export interface VerifyOrganicInput {
  buffer: Buffer;
  contentType: string;
  method: OrganicMethod;
}

export interface VerifyOrganicResult {
  aiLabel: 'ORGANIK_VALID' | 'PERLU_AUDIT' | null;
  aiConfidence: number | null;
  rtStatus: 'PENDING_RT';
  provider: 'deterministic' | 'gemini-vision';
}

export interface OrganicVerifier {
  verify(input: VerifyOrganicInput): Promise<VerifyOrganicResult>;
}

class DeterministicVerifier implements OrganicVerifier {
  async verify(): Promise<VerifyOrganicResult> {
    return {
      aiLabel: null,
      aiConfidence: null,
      rtStatus: 'PENDING_RT',
      provider: 'deterministic',
    };
  }
}

class GeminiVisionVerifier implements OrganicVerifier {
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async verify(input: VerifyOrganicInput): Promise<VerifyOrganicResult> {
    try {
      const endpoint =
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
      const prompt = [
        `Periksa apakah foto ini menunjukkan aktivitas pengolahan sampah organik rumah tangga metode ${input.method} (komposter, ember tumpuk, lubang biopori, atau budidaya maggot BSF).`,
        'Jawab HANYA JSON valid: {"label":"ORGANIK_VALID"|"PERLU_AUDIT","confidence":0.0..1.0}',
      ].join(' ');

      const res = await fetch(`${endpoint}?key=${encodeURIComponent(this.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: input.contentType,
                    data: input.buffer.toString('base64'),
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      });

      if (!res.ok) {
        return {
          aiLabel: 'PERLU_AUDIT',
          aiConfidence: 0,
          rtStatus: 'PENDING_RT',
          provider: 'deterministic',
        };
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      const parsed = JSON.parse(rawText) as { label?: string; confidence?: number };
      const label = parsed.label === 'ORGANIK_VALID' ? 'ORGANIK_VALID' : 'PERLU_AUDIT';
      const confidence =
        typeof parsed.confidence === 'number'
          ? Math.max(0, Math.min(1, Number(parsed.confidence.toFixed(2))))
          : null;

      return {
        aiLabel: label,
        aiConfidence: confidence,
        rtStatus: 'PENDING_RT',
        provider: 'gemini-vision',
      };
    } catch {
      return {
        aiLabel: null,
        aiConfidence: null,
        rtStatus: 'PENDING_RT',
        provider: 'deterministic',
      };
    }
  }
}

export function getOrganicVerifier(): OrganicVerifier {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (key) {
    return new GeminiVisionVerifier(key);
  }
  return new DeterministicVerifier();
}

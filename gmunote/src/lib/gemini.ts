// Direct browser-side Gemini client.
// NOTE: VITE_GEMINI_API_KEY is bundled into the client and visible to anyone
// who inspects network requests. For production, proxy through a backend.

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const MODEL = "gemini-1.5-flash-latest";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export type GeminiMessage = { role: "user" | "model"; text: string };

export async function askGemini(
  messages: GeminiMessage[],
  systemInstruction?: string
): Promise<string> {
  if (!API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY in .env");
  }

  const body: Record<string, unknown> = {
    contents: messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const res = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText}`);
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("") ?? "";
  return text.trim() || "(No response)";
}

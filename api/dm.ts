/**
 * Serverless Function opcional (Vercel / Cloud Functions) para manter GEMINI_API_KEY no servidor.
 */
interface ProxyRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: { model?: string; systemPrompt?: string; prompt?: string };
}

interface ProxyResponse {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void; end: () => void };
}

const buckets = new Map<string, number[]>();

export default async function handler(req: ProxyRequest, res: ProxyResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método não permitido' });
    return;
  }

  const ip = String(req.headers?.['x-forwarded-for'] || 'local');
  const now = Date.now();
  const list = (buckets.get(ip) || []).filter((ts) => now - ts < 60_000);
  if (list.length >= 20) {
    res.status(429).json({ error: 'Muitas requisições. Aguarde um minuto.' });
    return;
  }
  list.push(now);
  buckets.set(ip, list);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY ausente no ambiente.' });
    return;
  }

  const model = req.body?.model === 'gemini-2.5-pro' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: req.body?.systemPrompt
          ? { parts: [{ text: req.body.systemPrompt }] }
          : undefined,
        contents: [{ role: 'user', parts: [{ text: String(req.body?.prompt || '') }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.85 },
      }),
    },
  );

  const data: unknown = await upstream.json();
  res.status(upstream.status).json(data);
}

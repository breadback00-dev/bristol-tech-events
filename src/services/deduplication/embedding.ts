// OpenAI text-embedding-3-small: 1536 dimensions, matches VECTOR(1536) in schema.
// Uses fetch directly — no openai SDK required.
const OPENAI_EMBEDDINGS_URL = 'https://api.openai.com/v1/embeddings'
const EMBEDDING_MODEL = 'text-embedding-3-small'
const MAX_INPUT_CHARS = 8_000 // safety margin below the token limit

export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('Missing OPENAI_API_KEY environment variable')

  const response = await fetch(OPENAI_EMBEDDINGS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: text.slice(0, MAX_INPUT_CHARS),
    }),
  })

  if (!response.ok) {
    const body = await response.text()
    throw new Error(`OpenAI embeddings API error ${response.status}: ${body}`)
  }

  const data = (await response.json()) as {
    data: Array<{ embedding: number[] }>
  }

  const embedding = data.data[0]?.embedding
  if (!embedding) throw new Error('OpenAI returned empty embedding data')

  return embedding
}

/** Build the text we embed for an event: title + description (space-joined). */
export function buildEmbeddingText(title: string, description: string | null): string {
  return [title, description].filter(Boolean).join(' ')
}

import { ApiError } from './api'

export const hasGemini = () => Boolean(process.env.GEMINI_API_KEY)

/** Asks Gemini a question and returns its JSON answer. */
export async function askGemini(prompt: string): Promise<unknown> {
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest'
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(25_000),
    })
    if (!response.ok) throw new Error(`Gemini answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
    const answer = await response.json()
    return JSON.parse(answer.candidates[0].content.parts.map((part: { text?: string }) => part.text ?? '').join(''))
  } catch (error) {
    console.error('Gemini failed:', error)
    throw new ApiError(502, "Gemini isn't answering right now. Try again later.")
  }
}

const PROMPT_PREFIX = /^Reflecting on: "([\s\S]*?)"\n\n/;

/** Split the stored "Reflecting on" prefix from a reflection's body for display. */
export function splitPrompt(text: string) {
  const match = text.match(PROMPT_PREFIX);
  return match ? { prompt: match[1], body: text.slice(match[0].length) } : { prompt: null, body: text };
}

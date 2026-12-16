import type { AppRoute } from '@/lib/routes';
import { useAiGenerationStore } from '@/features/ai/useAiGenerationStore';

/** Matches the AI form's minimum prompt length. */
export const LANDING_MIN_PROMPT_LENGTH = 3;

/**
 * Hands a landing-page topic to the editor's AI prompt and opens the world map.
 * Returns false (and navigates nowhere) when the prompt is too short.
 */
export function openPromptInEditor(
  prompt: string,
  navigate: (route: AppRoute) => void,
): boolean {
  const text = prompt.trim();
  if (text.length < LANDING_MIN_PROMPT_LENGTH) return false;
  useAiGenerationStore.getState().setPrompt(text);
  navigate('world-editor');
  return true;
}

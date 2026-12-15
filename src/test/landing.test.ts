import { beforeEach, describe, expect, it } from 'vitest';
import { useAiGenerationStore } from '../features/ai/useAiGenerationStore';
import { openPromptInEditor } from '../features/landing/landingActions';
import type { AppRoute } from '../lib/routes';

describe('landing prompt handoff', () => {
  beforeEach(() => {
    useAiGenerationStore.setState({ prompt: '' });
  });

  it('trims the prompt, stores it, and opens the world editor', () => {
    const routes: AppRoute[] = [];
    const opened = openPromptInEditor('  Map which side of the road countries drive on  ', (route) =>
      routes.push(route),
    );

    expect(opened).toBe(true);
    expect(useAiGenerationStore.getState().prompt).toBe(
      'Map which side of the road countries drive on',
    );
    expect(routes).toEqual(['world-editor']);
  });

  it('rejects a prompt shorter than 3 characters without navigating', () => {
    const routes: AppRoute[] = [];
    const opened = openPromptInEditor('  a  ', (route) => routes.push(route));

    expect(opened).toBe(false);
    expect(useAiGenerationStore.getState().prompt).toBe('');
    expect(routes).toEqual([]);
  });
});

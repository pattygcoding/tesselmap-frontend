import { t } from '../../i18n';

/**
 * User-facing AI label, sourced from `en.json`.
 *
 * Provider/model naming (e.g. the upstream LLM vendor) is deliberately kept in the backend;
 * the frontend only ever shows this neutral product label.
 */
export const AI_MODEL_LABEL = t('ai.modelLabel');

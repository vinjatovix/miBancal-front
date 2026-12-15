import type {
  AnomalyRemedy,
  AnomalyRemedyView
} from '../../../../../types/Anomaly/Anomaly';
import { isRemedySummary } from '../../../../../types/Anomaly/Anomaly';
import type { SupportResource } from '../../../../../types/SupportResource';
import type {
  AnomalyFormState,
  AnomalyRemedyFormItem,
  SupportResourceFormItem
} from '../types';

export function anomalyRemediesToFormState(
  remedies?: AnomalyRemedyView[]
): AnomalyRemedyFormItem[] {
  if (!remedies) return [];

  return remedies.map((remedy) => ({
    id: crypto.randomUUID(),
    input: isRemedySummary(remedy.input) ? remedy.input.slug : remedy.input,
    purposes: remedy.purposes ? [...remedy.purposes] : [],
    resources: (remedy.resources ?? []).map((r) => ({
      id: crypto.randomUUID(),
      url: r.url,
      type: r.type,
      title: r.title ?? '',
      source: r.source ?? ''
    }))
  }));
}

function buildRemedyResources(
  resources: readonly SupportResourceFormItem[]
): SupportResource[] {
  return resources
    .filter((r) => r.url.trim() !== '')
    .map((r) => {
      const title = r.title.trim();
      const source = r.source.trim();
      return {
        type: r.type,
        url: r.url.trim(),
        ...(title ? { title } : {}),
        ...(source ? { source } : {})
      };
    });
}

export function formStateToAnomalyRemedies(
  items: readonly AnomalyRemedyFormItem[]
): AnomalyRemedy[] {
  return items.map((item) => {
    const resources = buildRemedyResources(item.resources);
    return {
      input: item.input,
      ...(item.purposes.length > 0 ? { purposes: [...item.purposes] } : {}),
      ...(resources.length > 0 ? { resources } : {})
    };
  });
}

function serializeRemedy(remedy: AnomalyRemedyFormItem) {
  return {
    input: remedy.input,
    purposes: [...remedy.purposes].sort((a, b) => a.localeCompare(b)),
    resources: remedy.resources
      .filter((r) => r.url.trim() !== '')
      .map((r) => ({
        type: r.type,
        url: r.url.trim(),
        title: r.title.trim(),
        source: r.source.trim()
      }))
  };
}

export function changedRemedies(
  state: AnomalyFormState,
  initial: AnomalyFormState
): { remedies?: AnomalyRemedy[] | null } {
  const currentSerialized = state.remedies.map(serializeRemedy);
  const initialSerialized = initial.remedies.map(serializeRemedy);

  if (JSON.stringify(currentSerialized) === JSON.stringify(initialSerialized)) {
    return {};
  }

  if (state.remedies.length === 0) {
    return initial.remedies.length > 0 ? { remedies: null } : {};
  }

  return { remedies: formStateToAnomalyRemedies(state.remedies) };
}

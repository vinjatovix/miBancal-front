import type { OutlookRemedy } from '../../../../../types/Location/AnomalyOutlook';
import {
  toRemedyPurposeView,
  type RemedyPurposeView
} from './outlookValueViews';

export interface OutlookRemedyView {
  readonly slug: string;
  readonly name: string;
  readonly purposes: readonly RemedyPurposeView[];
}

export function toRemedyView(remedy: OutlookRemedy): OutlookRemedyView {
  return {
    slug: remedy.slug,
    name: remedy.name,
    purposes: remedy.purposes.map(toRemedyPurposeView)
  };
}

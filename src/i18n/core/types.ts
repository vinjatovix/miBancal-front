import type { anomalyMessages } from '../messages/anomaly';
import type { anomalyOutlookMessages } from '../messages/anomalyOutlook';
import type { bedsMessages } from '../messages/beds';
import type { consentMessages } from '../messages/consent';
import type { coreMessages } from '../messages/core';
import type { cropDetailsMessages } from '../messages/cropDetails';
import type { cultivationLogMessages } from '../messages/cultivationLog';
import type { designSystemMessages } from '../messages/designSystem';
import type { familyMessages } from '../messages/family';
import type { gardenInputMessages } from '../messages/gardenInput';
import type { glossaryMessages } from '../messages/glossary';
import type { journalMessages } from '../messages/journal';
import type { layoutSavingMessages } from '../messages/layoutSaving';
import type { layoutShortcutsMessages } from '../messages/layoutShortcuts';
import type { legalChangeMessages } from '../messages/legalChange';
import type { locationSharingMessages } from '../messages/locationSharing';
import type { locationsMessages } from '../messages/locations';
import type { plantMessages } from '../messages/plant';
import type { plantingConfirmationMessages } from '../messages/plantingConfirmation';
import type { plantRelationsMessages } from '../messages/plantRelations';
import type { pwaMessages } from '../messages/pwa';
import type { reminderCompletionMessages } from '../messages/reminderCompletion';
import type { remindersMessages } from '../messages/reminders';
import type { seedsMessages } from '../messages/seeds';
import type { seoMessages } from '../messages/seo';
import type { settingsMessages } from '../messages/settings';
import type { shareRecordMessages } from '../messages/shareRecord';
import type { themeMessages } from '../messages/theme';
import type { gardenPdfMessages } from '../messages/gardenPdf';
import type { plantLegendMessages } from '../messages/plantLegend';
import type { touchPlanMessages } from '../messages/touchPlan';
import type { transplantMessages } from '../messages/transplant';
import type { weatherMessages } from '../messages/weather';

export type Dictionary = typeof coreMessages &
  typeof consentMessages &
  typeof familyMessages &
  typeof anomalyMessages &
  typeof gardenInputMessages &
  typeof plantMessages &
  typeof plantingConfirmationMessages &
  typeof plantRelationsMessages &
  typeof pwaMessages &
  typeof themeMessages &
  typeof glossaryMessages &
  typeof designSystemMessages &
  typeof locationSharingMessages &
  typeof locationsMessages &
  typeof bedsMessages &
  typeof weatherMessages &
  typeof anomalyOutlookMessages &
  typeof remindersMessages &
  typeof reminderCompletionMessages &
  typeof seedsMessages &
  typeof cropDetailsMessages &
  typeof cultivationLogMessages &
  typeof journalMessages &
  typeof gardenPdfMessages &
  typeof plantLegendMessages &
  typeof touchPlanMessages &
  typeof transplantMessages &
  typeof layoutSavingMessages &
  typeof layoutShortcutsMessages &
  typeof legalChangeMessages &
  typeof seoMessages &
  typeof settingsMessages &
  typeof shareRecordMessages;

type Join<K, P> = K extends string
  ? P extends string
    ? `${K}.${P}`
    : never
  : never;

type DeepKeys<T> = {
  [K in keyof T]: T[K] extends string ? K : Join<K, DeepKeys<T[K]>>;
}[keyof T];

export type I18nKey = DeepKeys<Dictionary>;

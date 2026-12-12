import type {
  AnomalyOutlook,
  AnomalyOutlookAvailable,
  OutlookCrop,
  WeatherRiskDay,
  WeatherRiskEntry
} from '../../../../../types/Location/AnomalyOutlook';
import {
  buildInfectionEventsView,
  type InfectionEventsView
} from './infectionEventView';
import { groupByAttention } from './outlookOrdering';
import { toRemedyView, type OutlookRemedyView } from './outlookRemedyView';
import {
  toAttentionView,
  toCategoryView,
  toHemisphereView,
  type AttentionView,
  type CategoryView
} from './outlookValueViews';
import {
  buildWeatherRiskStrip,
  timeframeOf,
  type WeatherRiskStripView
} from './weatherRiskStripView';

export type WeatherRiskSeasonMark = 'current' | 'pastOnly' | 'none' | 'noDays';

export interface WeatherRiskEntryView {
  readonly slug: string;
  readonly name: string;
  readonly scientificName?: string;
  readonly category: CategoryView;
  readonly attention: AttentionView;
  readonly approximate: boolean;
  readonly daysWithoutWeather: number;
  readonly hasCriteria: boolean;
  readonly seasonMark: WeatherRiskSeasonMark;
  readonly forecastWithoutWeather: boolean;
  readonly strip: WeatherRiskStripView | null;
  readonly events: InfectionEventsView;
  readonly remedies: readonly OutlookRemedyView[];
  readonly affectedCrops: readonly OutlookCrop[];
}

export interface WeatherRiskSectionView {
  readonly asOf: string;
  readonly prominent: readonly WeatherRiskEntryView[];
  readonly quiet: readonly WeatherRiskEntryView[];
  readonly unrated: readonly WeatherRiskEntryView[];
  readonly total: number;
  readonly anyApproximate: boolean;
  readonly anySeasonOnly: boolean;
  readonly anyWithCriteria: boolean;
  readonly southernHemisphere: boolean;
}

function daysFromToday(
  days: readonly WeatherRiskDay[],
  asOf: string
): readonly WeatherRiskDay[] {
  return days.filter((day) => timeframeOf(day.date, asOf) !== 'past');
}

function seasonMarkOf(
  days: readonly WeatherRiskDay[],
  asOf: string
): WeatherRiskSeasonMark {
  if (days.length === 0) return 'noDays';
  if (daysFromToday(days, asOf).some((day) => day.inSeason)) return 'current';
  return days.some((day) => day.inSeason) ? 'pastOnly' : 'none';
}

function hasForecastWithoutWeather(
  days: readonly WeatherRiskDay[],
  asOf: string
): boolean {
  const upcoming = daysFromToday(days, asOf);
  return (
    upcoming.length > 0 &&
    upcoming.every((day) => day.infection === 'withoutWeather')
  );
}

function toEntryView(
  entry: WeatherRiskEntry,
  asOf: string
): WeatherRiskEntryView {
  const hasCriteria = entry.days.some((day) => day.infection !== undefined);
  const strip = buildWeatherRiskStrip(entry.days, entry.infectionEvents, asOf);
  return {
    slug: entry.slug,
    name: entry.name,
    scientificName: entry.scientificName,
    category: toCategoryView(entry.category),
    attention: toAttentionView(entry.attention),
    approximate: entry.approximate,
    daysWithoutWeather: entry.daysWithoutWeather,
    hasCriteria,
    seasonMark: seasonMarkOf(entry.days, asOf),
    forecastWithoutWeather: hasForecastWithoutWeather(entry.days, asOf),
    strip,
    events: buildInfectionEventsView({
      events: entry.infectionEvents,
      days: entry.days,
      strip,
      hasCriteria
    }),
    remedies: entry.remedies.map(toRemedyView),
    affectedCrops: entry.affectedCrops
  };
}

function toSectionView(
  outlook: AnomalyOutlookAvailable
): WeatherRiskSectionView {
  const entries = outlook.weatherRisks.map((entry) =>
    toEntryView(entry, outlook.asOf)
  );
  return {
    asOf: outlook.asOf,
    ...groupByAttention(entries),
    total: entries.length,
    anyApproximate: entries.some((entry) => entry.approximate),
    anySeasonOnly: entries.some((entry) => !entry.hasCriteria),
    anyWithCriteria: entries.some((entry) => entry.hasCriteria),
    southernHemisphere: toHemisphereView(outlook.hemisphere) === 'south'
  };
}

export function buildWeatherRiskSectionView(
  outlook: AnomalyOutlook
): WeatherRiskSectionView | null {
  return outlook.status === 'available' ? toSectionView(outlook) : null;
}

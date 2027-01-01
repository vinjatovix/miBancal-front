import { useCallback, useState, type DragEvent, type JSX } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../i18n/core/t';
import Icon from '../../../shared/components/Icon/Icon';
import Button from '../../../shared/components/Button/Button';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import { Loader } from '../../../shared/components/Loader/Loader';
import ScientificName from '../../../shared/components/ScientificName/ScientificName';
import { isRepeatedEscape } from '../../../shared/utils/isRepeatedEscape';
import { useDebouncedCallback } from '../../plants/PlantFilters/hooks/useDebouncedCallback';
import type { PlantListItem } from '../../../types/Plants/Plant';
import { usePlantCatalog } from '../../../pages/beds/hooks/usePlantCatalog';
import { calculateVitalRadius } from './utils/spatialCollisions';
import { PLANT_DRAG_MIME } from './placementDnd';

import './plantPlacementPalette.css';

export interface PlantPlacementPaletteProps {
  readonly isOpen: boolean;
  readonly onClose?: () => void;
  readonly onSelectPlant: (plant: PlantListItem) => void;
  readonly activePlacingPlantId?: string | null;
  readonly onCancelPlacing?: () => void;
  readonly onOpenManual?: () => void;
  readonly onDragPlant?: (plant: PlantListItem) => void;
  readonly onDragEnd?: () => void;
  readonly disabled?: boolean;
  readonly onSearchEscape?: () => void;
}

const CATALOG_SOURCES = {
  all: 'all',
  favorites: 'favorites'
} as const;

type CatalogSource = (typeof CATALOG_SOURCES)[keyof typeof CATALOG_SOURCES];

function spacingMin(plant: PlantListItem): number | undefined {
  return plant.traits.spacingCm?.min;
}

export default function PlantPlacementPalette({
  isOpen,
  onClose,
  onSelectPlant,
  activePlacingPlantId,
  onCancelPlacing,
  onOpenManual,
  onDragPlant,
  onDragEnd,
  disabled = false,
  onSearchEscape
}: PlantPlacementPaletteProps): JSX.Element | null {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [source, setSource] = useState<CatalogSource>(CATALOG_SOURCES.all);
  const debounced = useDebouncedCallback<string>(setSearch, 300);

  const onSearchChange = useCallback(
    (value: string) => {
      setSearchInput(value);
      debounced.call(value);
    },
    [debounced]
  );

  const onlyFavorites = source === CATALOG_SOURCES.favorites;
  const hasSearch = search.trim() !== '';
  const shouldLoad = onlyFavorites || hasSearch;

  const query = usePlantCatalog(search, { onlyFavorites, enabled: shouldLoad });
  const plants = query.data?.data ?? [];
  const emptyKey = onlyFavorites
    ? 'bed.placement.palette_empty_favorites'
    : 'bed.placement.palette_empty';

  const handleDragStart = useCallback(
    (plant: PlantListItem) => (event: DragEvent<HTMLButtonElement>) => {
      event.dataTransfer.setData(PLANT_DRAG_MIME, plant.id);
      event.dataTransfer.setData('text/plain', plant.id);
      event.dataTransfer.effectAllowed = 'copy';
      onDragPlant?.(plant);
    },
    [onDragPlant]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <section
      className="plant-placement-palette"
      aria-label={t('bed.placement.palette_title')}
    >
      <div className="plant-placement-palette__header">
        <h2 className="plant-placement-palette__title">
          {t('bed.placement.palette_title')}
        </h2>
        {onClose && (
          <button
            type="button"
            className="plant-placement-palette__close"
            onClick={onClose}
            aria-label={t('bed.placement.palette_close')}
          >
            <Icon name="close" decorative />
          </button>
        )}
      </div>

      <label className="plant-placement-palette__search">
        <span className="sr-only">{t('bed.placement.search_label')}</span>
        <Icon name="search" decorative />
        <input
          type="search"
          value={searchInput}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || isRepeatedEscape(event)) return;
            onSearchEscape?.();
          }}
          placeholder={t('bed.placement.search_placeholder')}
          aria-label={t('bed.placement.search_label')}
        />
      </label>

      <fieldset
        className="plant-placement-palette__source"
        aria-label={t('bed.placement.source_label')}
      >
        <button
          type="button"
          className={`plant-placement-palette__source-option ${
            source === CATALOG_SOURCES.all
              ? 'plant-placement-palette__source-option--active'
              : ''
          }`}
          aria-pressed={source === CATALOG_SOURCES.all}
          onClick={() => setSource(CATALOG_SOURCES.all)}
        >
          {t('bed.placement.source_all')}
        </button>
        <button
          type="button"
          className={`plant-placement-palette__source-option ${
            source === CATALOG_SOURCES.favorites
              ? 'plant-placement-palette__source-option--active'
              : ''
          }`}
          aria-pressed={source === CATALOG_SOURCES.favorites}
          onClick={() => setSource(CATALOG_SOURCES.favorites)}
        >
          {t('bed.placement.source_favorites')}
        </button>
      </fieldset>

      {onOpenManual && (
        <Button
          variant="secondary"
          size="sm"
          icon="straighten"
          onClick={onOpenManual}
        >
          {t('bed.placement.manual_action')}
        </Button>
      )}

      <div className="plant-placement-palette__body">
        {query.isLoading && <Loader labelKey="bed.placement.palette_loading" />}
        {query.isError && (
          <p className="plant-placement-palette__error" role="alert">
            {t('bed.placement.palette_error')}
          </p>
        )}
        {!shouldLoad && (
          <p className="plant-placement-palette__empty">
            {t('bed.placement.palette_search_prompt')}
          </p>
        )}
        {shouldLoad &&
          !query.isLoading &&
          !query.isError &&
          plants.length === 0 && (
            <div className="plant-placement-palette__empty-state">
              <p className="plant-placement-palette__empty">{t(emptyKey)}</p>
              <Link
                to="/plants/new"
                className="app-button app-button--secondary app-button--sm"
              >
                {t('bed.placement.palette_create_plant')}
              </Link>
            </div>
          )}
        <ul className="plant-placement-palette__list">
          {plants.map((plant) => {
            const min = spacingMin(plant);
            const radius = calculateVitalRadius(min);
            const isActive = activePlacingPlantId === plant.id;
            return (
              <li key={plant.id}>
                <LockableButton
                  className={`plant-placement-palette__card ${
                    isActive ? 'plant-placement-palette__card--active' : ''
                  }`}
                  draggable={!disabled}
                  disabled={disabled}
                  onDragEnd={onDragEnd}
                  onDragStart={handleDragStart(plant)}
                  onClick={() =>
                    isActive ? onCancelPlacing?.() : onSelectPlant(plant)
                  }
                  aria-pressed={isActive}
                  aria-label={t('bed.placement.plant_place_action', {
                    name: plant.identity.name.primary
                  })}
                >
                  <span className="plant-placement-palette__card-icon">
                    <Icon name="potted_plant" decorative />
                  </span>
                  <span className="plant-placement-palette__card-text">
                    <span className="plant-placement-palette__card-name">
                      {plant.identity.name.primary}
                    </span>
                    {plant.identity.scientificName && (
                      <ScientificName>
                        {plant.identity.scientificName}
                      </ScientificName>
                    )}
                    <span className="plant-placement-palette__card-meta">
                      {t('bed.placement.vital_radius', {
                        radius: String(radius)
                      })}
                    </span>
                  </span>
                </LockableButton>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

import type { UseQueryResult } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent
} from 'react';

import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import Icon from '../../../../shared/components/Icon/Icon';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import { nextHighlightedIndex } from './utils/anomalyPickerNavigation';
import { filterAnomalyOptions } from './utils/plantFormAnomalyMapper';

import './anomalyPicker.css';

type AnomalyCatalogState = Pick<
  UseQueryResult<AnomalySummary[]>,
  'data' | 'isPending' | 'isError' | 'refetch'
>;

interface AnomalyPickerProps {
  readonly catalog: AnomalyCatalogState;
  readonly selectedSlugs: readonly string[];
  readonly isAtMax: boolean;
  readonly onAdd: (slug: string) => void;
}

function optionLabel(anomaly: AnomalySummary): string {
  return t('plant.form.anomalies.option', {
    name: anomaly.name,
    category: tValue('anomaly.categoryValues', anomaly.category)
  });
}

function resultsText(count: number): string {
  if (count === 0) return t('plant.form.anomalies.no_results');
  if (count === 1) return t('plant.form.anomalies.results_count_one');
  return t('plant.form.anomalies.results_count_other', { count });
}

function statusText(
  catalog: AnomalyCatalogState,
  isAtMax: boolean,
  resultCount: number | null
): string {
  if (catalog.isError) return t('plant.form.anomalies.load_error');
  if (isAtMax) return t('plant.form.anomalies.max_reached');
  if (catalog.isPending) return t('plant.form.anomalies.loading');
  return resultCount === null ? '' : resultsText(resultCount);
}

function useCloseOnOutsideClick(onClose: () => void) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handleMouseDown(event: MouseEvent) {
      const isInside =
        event.target instanceof Node &&
        wrapperRef.current?.contains(event.target);
      if (!isInside) onClose();
    }
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [onClose]);
  return wrapperRef;
}

export function AnomalyPicker({
  catalog,
  selectedSlugs,
  isAtMax,
  onAdd
}: AnomalyPickerProps) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const close = useCallback(() => setIsOpen(false), []);
  const wrapperRef = useCloseOnOutsideClick(close);

  const options =
    catalog.data && query.trim()
      ? filterAnomalyOptions(catalog.data, query, selectedSlugs)
      : [];
  const isExpanded = isOpen && options.length > 0;
  const activeOption = isExpanded ? options[highlightedIndex] : undefined;
  const optionId = (slug: string) => `${baseId}-option-${slug}`;

  const handleSelect = (anomaly: AnomalySummary) => {
    onAdd(anomaly.slug);
    setQuery('');
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeOption) handleSelect(activeOption);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setHighlightedIndex((current) =>
        nextHighlightedIndex(event.key, current, options.length)
      );
    }
  };

  return (
    <div className="anomaly-picker" ref={wrapperRef}>
      <div className="anomaly-picker__input-wrapper">
        <Icon name="search" decorative className="anomaly-picker__icon" />
        <input
          type="text"
          role="combobox"
          className="anomaly-picker__input"
          aria-label={t('plant.form.anomalies.search_label')}
          aria-expanded={isExpanded}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeOption ? optionId(activeOption.slug) : undefined
          }
          value={query}
          disabled={isAtMax}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>
      {isExpanded && (
        <ul id={listboxId} role="listbox" className="anomaly-picker__listbox">
          {options.map((anomaly, index) => (
            <li
              key={anomaly.slug}
              id={optionId(anomaly.slug)}
              role="option"
              aria-selected={index === highlightedIndex}
              className={`anomaly-picker__option${
                index === highlightedIndex
                  ? ' anomaly-picker__option--highlighted'
                  : ''
              }`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleSelect(anomaly)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  handleSelect(anomaly);
                }
              }}
            >
              {optionLabel(anomaly)}
            </li>
          ))}
        </ul>
      )}
      <div className="anomaly-picker__status-row">
        <p className="anomaly-picker__status" aria-live="polite">
          {statusText(
            catalog,
            isAtMax,
            isOpen && query.trim() ? options.length : null
          )}
        </p>
        {catalog.isError && (
          <button
            type="button"
            className="anomaly-picker__retry"
            onClick={() => void catalog.refetch()}
          >
            {t('errors.actions.retry')}
          </button>
        )}
      </div>
    </div>
  );
}

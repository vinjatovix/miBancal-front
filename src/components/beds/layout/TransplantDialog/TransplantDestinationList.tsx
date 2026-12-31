import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import {
  DESTINATION_PLACEMENTS,
  type TransplantDestination,
  type TransplantDestinationGroup
} from '../../../../pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';

export interface TransplantDestinationListProps {
  readonly groups: readonly TransplantDestinationGroup[];
  readonly hasMatches: boolean;
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly search: string;
  readonly onSearchChange: (search: string) => void;
  readonly selectedId: string | null;
  readonly onSelect: (bedId: string) => void;
}

function optionLabel(destination: TransplantDestination): string {
  return destination.placement === DESTINATION_PLACEMENTS.here
    ? destination.name
    : t('transplant.destinations.option_elsewhere', {
        bed: destination.name,
        location: destination.locationName
      });
}

function NoMatches(): JSX.Element {
  return (
    <p className="transplant-dialog__empty">
      {t('transplant.destinations.no_results')}
    </p>
  );
}

interface DestinationOptionProps {
  readonly destination: TransplantDestination;
  readonly name: string;
  readonly isSelected: boolean;
  readonly onSelect: (bedId: string) => void;
}

function DestinationOption({
  destination,
  name,
  isSelected,
  onSelect
}: DestinationOptionProps): JSX.Element {
  return (
    <label className="transplant-dialog__option">
      <input
        type="radio"
        name={name}
        value={destination.id}
        checked={isSelected}
        onChange={() => onSelect(destination.id)}
      />
      <span>{optionLabel(destination)}</span>
    </label>
  );
}

type DestinationGroupsProps = Pick<
  TransplantDestinationListProps,
  'groups' | 'selectedId' | 'onSelect'
> & { readonly titleId: string };

function DestinationGroups({
  groups,
  selectedId,
  onSelect,
  titleId
}: DestinationGroupsProps): JSX.Element {
  const name = useId();
  return (
    <fieldset
      className="transplant-dialog__destinations"
      role="radiogroup"
      aria-labelledby={titleId}
    >
      {groups.map((group) => (
        <fieldset key={group.locationId} className="transplant-dialog__group">
          <legend className="transplant-dialog__group-title">
            {group.locationName}
          </legend>
          {group.kinds.map(({ kind, beds }) => (
            <fieldset key={kind} className="transplant-dialog__group">
              <legend className="transplant-dialog__kind-title">
                {t(`transplant.destinations.kinds.${kind}`)}
              </legend>
              {beds.map((destination) => (
                <DestinationOption
                  key={destination.id}
                  destination={destination}
                  name={name}
                  isSelected={selectedId === destination.id}
                  onSelect={onSelect}
                />
              ))}
            </fieldset>
          ))}
        </fieldset>
      ))}
    </fieldset>
  );
}

type DestinationBodyProps = Omit<
  TransplantDestinationListProps,
  'onSearchChange'
> & { readonly titleId: string };

function DestinationBody(props: DestinationBodyProps): JSX.Element {
  if (props.isLoading) {
    return <Spinner labelKey="transplant.destinations.loading" />;
  }
  if (props.error) {
    return <ErrorResponse error={props.error} onRetry={props.onRetry} />;
  }
  if (props.groups.length === 0 && props.search.trim() === '') {
    return (
      <p className="transplant-dialog__empty">
        {t('transplant.destinations.empty')}
      </p>
    );
  }
  return (
    <>
      {!props.hasMatches && <NoMatches />}
      {props.groups.length > 0 && (
        <div className="transplant-dialog__list">
          <DestinationGroups
            groups={props.groups}
            selectedId={props.selectedId}
            onSelect={props.onSelect}
            titleId={props.titleId}
          />
        </div>
      )}
    </>
  );
}

export default function TransplantDestinationList(
  props: TransplantDestinationListProps
): JSX.Element {
  const { onSearchChange, ...body } = props;
  const titleId = useId();
  return (
    <>
      <div className="transplant-dialog__row">
        <h3 id={titleId} className="transplant-dialog__label">
          {t('transplant.destinations.group')}
        </h3>
        <input
          type="search"
          className="transplant-dialog__search"
          aria-label={t('transplant.destinations.search')}
          placeholder={t('transplant.destinations.search_placeholder')}
          value={props.search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
      <DestinationBody {...body} titleId={titleId} />
    </>
  );
}

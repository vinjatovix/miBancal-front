import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import '../../../../i18n/messages/transplant';
import type {
  TransplantDestination,
  TransplantDestinationGroup
} from '../../../../pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';

export interface TransplantDestinationListProps {
  readonly groups: readonly TransplantDestinationGroup[];
  readonly isLoading: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly search: string;
  readonly onSearchChange: (search: string) => void;
  readonly selectedId: string | null;
  readonly onSelect: (bedId: string) => void;
}

function optionLabel(destination: TransplantDestination): string {
  const type = destination.bedType
    ? tValue('bed.typeValues', destination.bedType)
    : t('transplant.destinations.untyped');
  return destination.placement === 'here'
    ? t('transplant.destinations.option', { bed: destination.name, type })
    : t('transplant.destinations.option_elsewhere', {
        bed: destination.name,
        type,
        location: destination.locationName
      });
}

function EmptyDestinations({ search }: { readonly search: string }) {
  return (
    <p className="transplant-dialog__empty">
      {search.trim() === ''
        ? t('transplant.destinations.empty')
        : t('transplant.destinations.no_results')}
    </p>
  );
}

interface DestinationGroupsProps {
  readonly groups: readonly TransplantDestinationGroup[];
  readonly selectedId: string | null;
  readonly onSelect: (bedId: string) => void;
}

function DestinationGroups({
  groups,
  selectedId,
  onSelect
}: DestinationGroupsProps): JSX.Element {
  const name = useId();
  return (
    <fieldset className="transplant-dialog__destinations" role="radiogroup">
      <legend className="transplant-dialog__legend">
        {t('transplant.destinations.group')}
      </legend>
      {groups.map((group) => (
        <fieldset key={group.locationId} className="transplant-dialog__group">
          <legend className="transplant-dialog__group-title">
            {group.locationName}
          </legend>
          {group.beds.map((destination) => (
            <label key={destination.id} className="transplant-dialog__option">
              <input
                type="radio"
                name={name}
                value={destination.id}
                checked={selectedId === destination.id}
                onChange={() => onSelect(destination.id)}
              />
              <span>{optionLabel(destination)}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </fieldset>
  );
}

type DestinationBodyProps = Omit<
  TransplantDestinationListProps,
  'onSearchChange'
>;

function DestinationBody(props: DestinationBodyProps) {
  if (props.isLoading) {
    return <Spinner labelKey="transplant.destinations.loading" />;
  }
  if (props.error) {
    return <ErrorResponse error={props.error} onRetry={props.onRetry} />;
  }
  if (props.groups.length === 0) {
    return <EmptyDestinations search={props.search} />;
  }
  return (
    <DestinationGroups
      groups={props.groups}
      selectedId={props.selectedId}
      onSelect={props.onSelect}
    />
  );
}

export default function TransplantDestinationList(
  props: TransplantDestinationListProps
): JSX.Element {
  const searchId = useId();
  return (
    <div className="transplant-dialog__field">
      <label htmlFor={searchId} className="transplant-dialog__label">
        {t('transplant.destinations.search')}
      </label>
      <input
        id={searchId}
        type="search"
        className="transplant-dialog__search"
        value={props.search}
        onChange={(event) => props.onSearchChange(event.target.value)}
      />
      <div className="transplant-dialog__list">
        <DestinationBody
          groups={props.groups}
          isLoading={props.isLoading}
          error={props.error}
          onRetry={props.onRetry}
          search={props.search}
          selectedId={props.selectedId}
          onSelect={props.onSelect}
        />
      </div>
    </div>
  );
}

import { Fragment, type JSX } from 'react';

import OutlookDisclosure from './OutlookDisclosure';

interface SluggedEntry {
  readonly slug: string;
}

interface OutlookEntryGroupsLabels {
  readonly list: string;
  readonly allQuiet: string;
  readonly quietGroup: string;
  readonly quietList: string;
  readonly unratedList: string;
}

interface OutlookEntryGroupsProps<T extends SluggedEntry> {
  readonly prominent: readonly T[];
  readonly quiet: readonly T[];
  readonly unrated: readonly T[];
  readonly labels: OutlookEntryGroupsLabels;
  readonly renderCard: (item: T) => JSX.Element;
  readonly singleColumn?: boolean;
}

interface EntryCardsProps<T extends SluggedEntry> {
  readonly label: string;
  readonly items: readonly T[];
  readonly renderCard: (item: T) => JSX.Element;
}

function EntryCards<T extends SluggedEntry>({
  label,
  items,
  renderCard
}: EntryCardsProps<T>): JSX.Element {
  return (
    <ul className="outlook-list__cards" aria-label={label}>
      {items.map((item) => (
        <Fragment key={item.slug}>{renderCard(item)}</Fragment>
      ))}
    </ul>
  );
}

export default function OutlookEntryGroups<T extends SluggedEntry>({
  prominent,
  quiet,
  unrated,
  labels,
  renderCard,
  singleColumn = false
}: OutlookEntryGroupsProps<T>): JSX.Element {
  const allQuiet = prominent.length === 0 && unrated.length === 0;
  const className = singleColumn
    ? 'outlook-list outlook-list--single-column'
    : 'outlook-list';

  return (
    <div className={className}>
      {prominent.length > 0 && (
        <EntryCards
          label={labels.list}
          items={prominent}
          renderCard={renderCard}
        />
      )}
      {allQuiet && <p className="outlook-list__notice">{labels.allQuiet}</p>}
      {quiet.length > 0 && (
        <OutlookDisclosure label={labels.quietGroup}>
          <EntryCards
            label={labels.quietList}
            items={quiet}
            renderCard={renderCard}
          />
        </OutlookDisclosure>
      )}
      {unrated.length > 0 && (
        <EntryCards
          label={labels.unratedList}
          items={unrated}
          renderCard={renderCard}
        />
      )}
    </div>
  );
}

import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import {
  DESTINATION_PLACEMENTS,
  type TransplantDestinationPlacement
} from '../../../../pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import type { TransplantPlan } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantPlan';
import type { TransplantDayError } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantPlacementState';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import TransplantDayField from './TransplantDayField';
import TransplantDestinationList, {
  type TransplantDestinationListProps
} from './TransplantDestinationList';
import TransplantResult, {
  type TransplantResultProps
} from './TransplantResult';

import './transplantDialog.css';

export interface TransplantDialogProps {
  readonly isOpen: boolean;
  readonly plan: TransplantPlan;
  readonly day: string;
  readonly dayError: TransplantDayError | null;
  readonly destinationPlacement: TransplantDestinationPlacement | null;
  readonly destinationList: TransplantDestinationListProps;
  readonly isPrickingOut?: boolean;
  readonly isSubmitting?: boolean;
  readonly failureMessage?: string | null;
  readonly onDayChange: (day: string) => void;
  readonly onCancel: () => void;
  readonly onPlace: () => void;
  readonly onLeaveUnplaced: () => void;
  readonly result?: TransplantResultProps | null;
}

function dialogTitle(plan: TransplantPlan): string {
  return plan.items.length === 1
    ? t('transplant.dialog.title_one', { plant: plan.items[0].commonName })
    : t('transplant.dialog.title_many', { count: plan.items.length });
}

function ExcludedNote({ plan }: { readonly plan: TransplantPlan }) {
  const { notLiving, entersLater } = plan.excluded;
  if (notLiving === 0 && entersLater === 0) return null;
  return (
    <ul className="transplant-dialog__notes">
      {notLiving > 0 && (
        <li>
          {notLiving === 1
            ? t('transplant.dialog.excluded_not_living_one')
            : t('transplant.dialog.excluded_not_living', { count: notLiving })}
        </li>
      )}
      {entersLater > 0 && (
        <li>
          {entersLater === 1
            ? t('transplant.dialog.excluded_enters_later_one')
            : t('transplant.dialog.excluded_enters_later', {
                count: entersLater
              })}
        </li>
      )}
    </ul>
  );
}

function hasDestinations(list: TransplantDestinationListProps): boolean {
  return !list.isLoading && !list.error && list.groups.length > 0;
}

type DialogFooterProps = Pick<
  TransplantDialogProps,
  | 'plan'
  | 'destinationList'
  | 'destinationPlacement'
  | 'isSubmitting'
  | 'onCancel'
  | 'onPlace'
  | 'onLeaveUnplaced'
>;

function DialogFooter(props: DialogFooterProps): JSX.Element {
  const isElsewhere =
    props.destinationPlacement === DESTINATION_PLACEMENTS.elsewhere;
  const isBlocked =
    props.destinationPlacement === null ||
    props.plan.tooMany ||
    props.isSubmitting ||
    !hasDestinations(props.destinationList);
  return (
    <div className="transplant-dialog__footer">
      <Button variant="secondary" onClick={props.onCancel}>
        {t('transplant.dialog.cancel')}
      </Button>
      <Button
        variant={isElsewhere ? 'primary' : 'secondary'}
        disabled={isBlocked}
        onClick={props.onLeaveUnplaced}
      >
        {t('transplant.dialog.leave_unplaced')}
      </Button>
      {!isElsewhere && (
        <Button variant="primary" disabled={isBlocked} onClick={props.onPlace}>
          {t('transplant.dialog.place')}
        </Button>
      )}
    </div>
  );
}

export default function TransplantDialog(
  props: TransplantDialogProps
): JSX.Element {
  const { plan, result } = props;
  if (result) return <TransplantResult {...result} />;
  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onCancel}
      title={dialogTitle(plan)}
      className="transplant-dialog transplant-dialog--choosing"
      footer={
        <DialogFooter
          plan={plan}
          destinationList={props.destinationList}
          destinationPlacement={props.destinationPlacement}
          isSubmitting={props.isSubmitting}
          onCancel={props.onCancel}
          onPlace={props.onPlace}
          onLeaveUnplaced={props.onLeaveUnplaced}
        />
      }
    >
      <div className="transplant-dialog__body">
        {props.failureMessage && (
          <p role="alert" className="transplant-dialog__error">
            {props.failureMessage}
          </p>
        )}
        <ExcludedNote plan={plan} />
        {plan.tooMany ? (
          <p role="alert" className="transplant-dialog__error">
            {t('transplant.dialog.too_many', { count: plan.items.length })}
          </p>
        ) : (
          <>
            <TransplantDayField
              cropCount={plan.items.length}
              day={props.day}
              minDay={plan.minDay}
              maxDay={plan.maxDay}
              error={props.dayError}
              onChange={props.onDayChange}
            />
            <TransplantDestinationList {...props.destinationList} />
            {props.isPrickingOut && (
              <p className="transplant-dialog__hint">
                {t('transplant.dialog.pricking_out')}
              </p>
            )}
            {props.destinationPlacement ===
              DESTINATION_PLACEMENTS.elsewhere && (
              <p className="transplant-dialog__hint">
                {plan.items.length === 1
                  ? t('transplant.dialog.elsewhere_one')
                  : t('transplant.dialog.elsewhere')}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

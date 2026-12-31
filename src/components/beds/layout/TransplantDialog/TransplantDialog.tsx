import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import type { TransplantDestinationPlacement } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import type { TransplantPlan } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantPlan';
import type { TransplantDayError } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantPlacementState';
import type { TransplantMode } from '../../../../pages/locations/LocationLayoutPage/hooks/transplantSession';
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
  readonly mode: TransplantMode;
  readonly destinationPlacement: TransplantDestinationPlacement | null;
  readonly destinationList: TransplantDestinationListProps;
  readonly isPrickingOut?: boolean;
  readonly isSubmitting?: boolean;
  readonly failureMessage?: string | null;
  readonly onDayChange: (day: string) => void;
  readonly onModeChange: (mode: TransplantMode) => void;
  readonly onCancel: () => void;
  readonly onPlace: () => void;
  readonly onConfirm: () => void;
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

interface ModeFieldProps {
  readonly mode: TransplantMode;
  readonly placement: TransplantDestinationPlacement | null;
  readonly onChange: (mode: TransplantMode) => void;
}

function ModeField({ mode, placement, onChange }: ModeFieldProps) {
  const name = useId();
  if (placement === null) return null;
  if (placement === 'elsewhere') {
    return (
      <p className="transplant-dialog__hint">
        {t('transplant.mode.elsewhere')}
      </p>
    );
  }
  const options: readonly TransplantMode[] = ['place', 'unplaced'];
  return (
    <fieldset className="transplant-dialog__modes" role="radiogroup">
      <legend className="transplant-dialog__legend">
        {t('transplant.mode.group')}
      </legend>
      {options.map((option) => (
        <label key={option} className="transplant-dialog__option">
          <input
            type="radio"
            name={name}
            value={option}
            checked={mode === option}
            onChange={() => onChange(option)}
          />
          <span>{t(`transplant.mode.${option}`)}</span>
        </label>
      ))}
    </fieldset>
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
  | 'mode'
  | 'isSubmitting'
  | 'onCancel'
  | 'onPlace'
  | 'onConfirm'
>;

function DialogFooter(props: DialogFooterProps): JSX.Element {
  const canAct = !props.plan.tooMany && hasDestinations(props.destinationList);
  const placesOnMap =
    props.destinationPlacement !== 'elsewhere' && props.mode === 'place';
  const noDestination = props.destinationPlacement === null;
  return (
    <div className="transplant-dialog__footer">
      <Button variant="secondary" onClick={props.onCancel}>
        {t('transplant.dialog.cancel')}
      </Button>
      {canAct && placesOnMap && (
        <Button
          variant="primary"
          disabled={noDestination}
          onClick={props.onPlace}
        >
          {t('transplant.dialog.place')}
        </Button>
      )}
      {canAct && !placesOnMap && (
        <Button
          variant="primary"
          disabled={noDestination || props.isSubmitting}
          onClick={props.onConfirm}
        >
          {t('transplant.dialog.confirm')}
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
      className="transplant-dialog"
      footer={
        <DialogFooter
          plan={plan}
          destinationList={props.destinationList}
          destinationPlacement={props.destinationPlacement}
          mode={props.mode}
          isSubmitting={props.isSubmitting}
          onCancel={props.onCancel}
          onPlace={props.onPlace}
          onConfirm={props.onConfirm}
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
            <ModeField
              mode={props.mode}
              placement={props.destinationPlacement}
              onChange={props.onModeChange}
            />
          </>
        )}
      </div>
    </Modal>
  );
}

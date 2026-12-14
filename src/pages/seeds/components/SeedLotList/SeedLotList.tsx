import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/seeds';
import Badge from '../../../../shared/components/Badge/Badge';
import Button from '../../../../shared/components/Button/Button';
import {
  isSeedLotExpired,
  seedLotOriginLabel
} from '../../../../shared/utils/seedLot/seedLotPresentation';
import type { SeedLot } from '../../../../types/SeedLot/SeedLot';
import './seedLotList.css';

export interface SeedLotListProps {
  readonly lots: readonly SeedLot[];
  readonly plantNames: ReadonlyMap<string, string>;
  readonly today: string;
  readonly onEdit: (lot: SeedLot) => void;
  readonly onDelete: (lot: SeedLot) => void;
}

export default function SeedLotList({
  lots,
  plantNames,
  today,
  onEdit,
  onDelete
}: SeedLotListProps) {
  return (
    <ul className="seed-lot-list" aria-label={t('seeds.page.title')}>
      {lots.map((lot) => {
        const plantName =
          plantNames.get(lot.plantId) ?? t('seeds.status.plant_unavailable');
        const expired = isSeedLotExpired(lot, today);
        const originText = seedLotOriginLabel(lot.origin);

        return (
          <li key={lot.id} className="seed-lot-card">
            <div className="seed-lot-card__header">
              <div className="seed-lot-card__titles">
                <h3 className="seed-lot-card__plant">{plantName}</h3>
                {lot.variety && (
                  <p className="seed-lot-card__variety">{lot.variety}</p>
                )}
              </div>
              {expired && (
                <Badge variant="unavailable">{t('seeds.status.expired')}</Badge>
              )}
            </div>

            <dl className="seed-lot-card__meta">
              <div className="seed-lot-card__meta-item">
                <dt className="seed-lot-card__meta-label">
                  {t('seeds.origin.label')}
                </dt>
                <dd className="seed-lot-card__meta-value">{originText}</dd>
              </div>

              {lot.season && (
                <div className="seed-lot-card__meta-item">
                  <dt className="seed-lot-card__meta-label">
                    {t('seeds.form.season')}
                  </dt>
                  <dd className="seed-lot-card__meta-value">{lot.season}</dd>
                </div>
              )}

              {lot.supplier && (
                <div className="seed-lot-card__meta-item">
                  <dt className="seed-lot-card__meta-label">
                    {t('seeds.form.supplier')}
                  </dt>
                  <dd className="seed-lot-card__meta-value">{lot.supplier}</dd>
                </div>
              )}

              {lot.expiresAt && (
                <div className="seed-lot-card__meta-item">
                  <dt className="seed-lot-card__meta-label">
                    {t('seeds.form.expiresAt')}
                  </dt>
                  <dd className="seed-lot-card__meta-value">{lot.expiresAt}</dd>
                </div>
              )}
            </dl>

            <div className="seed-lot-card__actions">
              <Button variant="neutral" size="sm" onClick={() => onEdit(lot)}>
                {t('common.edit')}
              </Button>
              <Button variant="danger" size="sm" onClick={() => onDelete(lot)}>
                {t('common.delete')}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

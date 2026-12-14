import { useCallback, useMemo, useState } from 'react';

import '../../i18n/messages/seeds';
import { t } from '../../i18n/core/t';
import PlantRelationSearchCombobox from '../../components/plants/PlantRelationSearchCombobox/PlantRelationSearchCombobox';
import Button from '../../shared/components/Button/Button';
import { ErrorResponse } from '../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../shared/components/Loader/Loader';
import Pagination from '../../shared/components/Pagination/Pagination';
import { useDocumentTitle } from '../../shared/hooks/useDocumentTitle';
import { useSeedLotPage } from '../../shared/hooks/useSeedLots';
import { useToastActions } from '../../shared/toast/useToast';
import { buildPaginationPages } from '../../shared/utils/pagination';
import { todayCalendarDate } from '../../shared/utils/todayCalendarDate';
import type { PlantListItem } from '../../types/Plants/Plant';
import type {
  CreateSeedLot,
  SeedLot,
  UpdateSeedLot
} from '../../types/SeedLot/SeedLot';
import SeedLotDeleteDialog from './components/SeedLotDeleteDialog/SeedLotDeleteDialog';
import SeedLotFormDialog from './components/SeedLotFormDialog/SeedLotFormDialog';
import SeedLotList from './components/SeedLotList/SeedLotList';
import { useSeedLotFilters } from './hooks/useSeedLotFilters';
import { useSeedLotMutations } from './hooks/useSeedLotMutations';
import { useSeedLotPlantNames } from './hooks/useSeedLotPlantNames';
import { classifySeedLotWriteError } from './utils/seedLotWriteErrors';
import './seedsPage.css';

const isCreateSeedLot = (
  payload: CreateSeedLot | UpdateSeedLot
): payload is CreateSeedLot => 'plantId' in payload;

export default function SeedsPage() {
  useDocumentTitle(t('seeds.page.title'));

  const { page, plantId, setPlantId, setPage } = useSeedLotFilters();
  const { data, isLoading, isError, error, refetch } = useSeedLotPage(
    page,
    plantId
  );
  const { create, update, remove } = useSeedLotMutations();
  const { showErrorToast } = useToastActions();

  const lots = useMemo(() => data?.data ?? [], [data?.data]);
  const pagination = data?.pagination;

  const plantIds = useMemo(() => lots.map((l) => l.plantId), [lots]);
  const { plantNames } = useSeedLotPlantNames(plantIds);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLot, setEditingLot] = useState<SeedLot | undefined>(undefined);
  const [deleteLot, setDeleteLot] = useState<SeedLot | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedFilterPlant, setSelectedFilterPlant] =
    useState<PlantListItem | null>(null);

  const today = useMemo(() => todayCalendarDate(), []);

  const totalPages = pagination?.totalPages ?? 1;
  const paginationPages = useMemo(
    () => (totalPages > 1 ? buildPaginationPages(page, totalPages) : []),
    [page, totalPages]
  );

  const handleOpenCreate = useCallback(() => {
    setEditingLot(undefined);
    setFormOpen(true);
  }, []);

  const handleOpenEdit = useCallback((lot: SeedLot) => {
    setEditingLot(lot);
    setFormOpen(true);
  }, []);

  const handleOpenDelete = useCallback((lot: SeedLot) => {
    setDeleteLot(lot);
  }, []);

  const handleFormSubmit = async (payload: CreateSeedLot | UpdateSeedLot) => {
    try {
      if (editingLot) {
        if (isCreateSeedLot(payload)) {
          throw new TypeError(
            'Expected update payload when editing a seed lot'
          );
        }
        await update(editingLot, payload);
      } else {
        if (!isCreateSeedLot(payload)) {
          throw new TypeError(
            'Expected create payload when creating a seed lot'
          );
        }
        await create(payload);
      }
    } catch (err) {
      const failure = classifySeedLotWriteError(err);
      if (failure.kind === 'conflictVersion') {
        await refetch();
        showErrorToast(undefined, t('seeds.errors.conflict_version'));
        setFormOpen(false);
        return;
      }
      if (failure.kind === 'notFound') {
        await refetch();
        showErrorToast(undefined, t('seeds.errors.not_found'));
        setFormOpen(false);
        return;
      }
      if (failure.kind === 'conflict') {
        showErrorToast(undefined, t('seeds.errors.conflict_create'));
        throw err;
      }
      throw err;
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteLot) return;
    setIsDeleting(true);
    try {
      await remove(deleteLot);
      setDeleteLot(null);
    } catch (err) {
      const failure = classifySeedLotWriteError(err);
      if (failure.kind === 'conflictVersion') {
        await refetch();
        showErrorToast(undefined, t('seeds.errors.conflict_version'));
        setDeleteLot(null);
        return;
      }
      if (failure.kind === 'notFound') {
        await refetch();
        showErrorToast(undefined, t('seeds.errors.not_found'));
        setDeleteLot(null);
        return;
      }
      showErrorToast(err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFilterPlantChange = (plant: PlantListItem | null) => {
    setSelectedFilterPlant(plant);
    setPlantId(plant?.id);
  };

  const handleClearFilter = () => {
    setSelectedFilterPlant(null);
    setPlantId(undefined);
  };

  const editingPlantName = editingLot
    ? plantNames.get(editingLot.plantId)
    : undefined;

  return (
    <div className="seeds-page">
      <header className="seeds-page__header">
        <div className="seeds-page__intro">
          <h1 className="seeds-page__title">{t('seeds.page.title')}</h1>
          <p className="seeds-page__description">{t('seeds.page.intro')}</p>
        </div>
        <Button variant="primary" onClick={handleOpenCreate}>
          {t('seeds.page.create')}
        </Button>
      </header>

      <section
        className="seeds-page__filters"
        aria-label={t('seeds.page.filter_plant')}
      >
        <div className="seeds-page__filter-combobox">
          <PlantRelationSearchCombobox
            selectedPlant={selectedFilterPlant}
            onSelectPlant={handleFilterPlantChange}
          />
        </div>
        {plantId && (
          <Button variant="neutral" size="sm" onClick={handleClearFilter}>
            {t('seeds.page.clear_filter')}
          </Button>
        )}
      </section>

      <main className="seeds-page__content">
        {isLoading && <Loader />}
        {isError && (
          <ErrorResponse
            error={error}
            onRetry={refetch}
            onClearFilters={plantId ? handleClearFilter : undefined}
          />
        )}
        {!isLoading && !isError && lots.length === 0 && (
          <div className="seeds-page__empty">
            <h2 className="seeds-page__empty-title">
              {t('seeds.page.empty_title')}
            </h2>
            <p className="seeds-page__empty-description">
              {t('seeds.page.empty_description')}
            </p>
            <Button variant="primary" onClick={handleOpenCreate}>
              {t('seeds.page.empty_action')}
            </Button>
          </div>
        )}
        {!isLoading && !isError && lots.length > 0 && (
          <>
            <SeedLotList
              lots={lots}
              plantNames={plantNames}
              today={today}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
            />
            {paginationPages.length > 0 && (
              <footer className="seeds-page__pagination">
                <Pagination
                  pages={paginationPages}
                  currentPage={page}
                  onPageChange={setPage}
                />
              </footer>
            )}
          </>
        )}
      </main>

      <SeedLotFormDialog
        key={editingLot?.id ?? (formOpen ? 'create' : 'closed')}
        isOpen={formOpen}
        lot={editingLot}
        initialPlantName={editingPlantName}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <SeedLotDeleteDialog
        isOpen={Boolean(deleteLot)}
        lot={deleteLot}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteLot(null)}
      />
    </div>
  );
}

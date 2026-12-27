import { lazy, Suspense, useContext, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useReportedNavigate } from '../../../shared/observability/useReportedNavigate';

import { t } from '../../../i18n/core/t';
import { AuthContext } from '../../../shared/auth/authContextDef';
import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../shared/components/Loader/Loader';
import { NotFound } from '../../../shared/components/NotFound/NotFound';
import { SectionErrorBoundary } from '../../../shared/components/SectionErrorBoundary/SectionErrorBoundary';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';
import { getDetailViewState } from '../../../shared/reactQuery/detailViewState';
import { plantKeys } from '../../../shared/reactQuery/plantKeys';
import { usePlantRoleScope } from '../../../shared/reactQuery/usePlantRoleScope';
import { RecordMetadata } from '../../../shared/seo/RecordMetadata';
import { plantPath } from '../../../shared/seo/recordPaths';
import { usePrimaryRecordAddress } from '../../../shared/seo/usePrimaryRecordAddress';

import { useDeletePlant } from '../hooks/useDeletePlant';
import { usePlant } from '../hooks/usePlant';
import { usePlantForEdit } from '../hooks/usePlantForEdit';
import {
  plantMetadataDescription,
  plantMetadataName
} from '../utils/plantMetadata';
import { readPlantSafety } from '../utils/plantSafety';
import { useToast } from '../../../shared/toast/useToast';
import { PlantDeleteConfirmModal } from '../components/PlantDeleteConfirmModal/PlantDeleteConfirmModal';

import PlantPdfExportModal from './components/PlantPdfExportModal/PlantPdfExportModal';
import { PlantDetailStickyHeader } from './components/PlantDetailStickyHeader';
import PlantCalendar from './components/PlantCalendar';
import PlantCultivation from './components/PlantCultivation';
import PlantEcology from './components/PlantEcology';
import PlantHero from './components/PlantHero';
import PlantNotes from './components/PlantNotes';
import { PlantPestsSection } from './components/PlantPestsSection';
import { PlantThermalSection } from './components/PlantThermalSection';
import PlantRelationsSection from '../../../components/plants/PlantRelationsSection/PlantRelationsSection';
import PlantResources from './components/PlantResources/PlantResources';
import PlantSafety from './components/PlantSafety';
import QuickFacts from './components/QuickFacts';

import './plantDetail.css';

const PlantInlineEditForm = lazy(() =>
  import('./components/PlantInlineEditForm').then((m) => ({
    default: m.PlantInlineEditForm
  }))
);

export default function PlantDetail() {
  const { slug } = useParams();
  const navigate = useReportedNavigate('plant-detail');
  const auth = useContext(AuthContext);
  const isEditor = auth?.isEditor ?? false;

  const [hemisphere, setHemisphere] = useState<'north' | 'south'>('north');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isDeleteConflict, setIsDeleteConflict] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [prevSlug, setPrevSlug] = useState<string | undefined>(slug);
  const { dismissAll, showErrorToast } = useToast();

  if (prevSlug !== slug) {
    setPrevSlug(slug);
    setIsEditing(false);
    setIsDeleteModalOpen(false);
    setIsDeleteConflict(false);
    setIsExportOpen(false);
  }

  const plantQuery = usePlant(slug);
  const plant = plantQuery.data;
  const plantForEditQuery = usePlantForEdit(plant?.id, isEditing || isEditor);
  const deleteMutation = useDeletePlant();
  const viewState = getDetailViewState(slug, plantQuery);
  const scope = usePlantRoleScope();

  usePrimaryRecordAddress({
    routeKey: slug,
    primary: plant && { key: plant.slug || plant.id, path: plantPath(plant) },
    query: plantQuery,
    toQueryKey: (key) => plantKeys.detail(key, scope),
    isEditing
  });

  const handleOpenDeleteModal = () => {
    dismissAll();
    setIsDeleteConflict(false);
    setIsDeleteModalOpen(true);
  };

  const handleCloseDeleteModal = () => {
    if (deleteMutation.isPending) return;
    setIsDeleteModalOpen(false);
    setIsDeleteConflict(false);
  };

  const handleConfirmDelete = async () => {
    if (!plant) return;
    let etag = plantForEditQuery.data?.etag;
    if (!etag) {
      try {
        const refetched = await plantForEditQuery.refetch();
        etag = refetched.data?.etag;
      } catch {
        showErrorToast(t('errors.app.title'));
        return;
      }
    }
    if (!etag) {
      showErrorToast(t('errors.app.title'));
      return;
    }

    setIsDeleteConflict(false);

    try {
      await deleteMutation.mutateAsync({ id: plant.id, etag });
      setIsDeleteModalOpen(false);
      navigate('/plants');
    } catch (err: unknown) {
      if (err instanceof PreconditionFailedError) {
        setIsDeleteConflict(true);
      }
      showErrorToast(err);
    }
  };

  const handleReloadConflict = async () => {
    setIsDeleteConflict(false);
    await Promise.all([plantQuery.refetch(), plantForEditQuery.refetch()]);
  };

  if (viewState === 'notFound') {
    return (
      <NotFound
        titleKey="notFound.plant.title"
        messageKey="notFound.plant.message"
        backTo="/plants"
        backLabelKey="notFound.backToPlants"
      />
    );
  }

  if (!plant) {
    return viewState === 'error' ? (
      <ErrorResponse
        error={plantQuery.error}
        onRetry={() => void plantQuery.refetch()}
      />
    ) : (
      <Loader labelKey="plant.detail.loading" />
    );
  }

  const metadata = (
    <RecordMetadata
      path={plantPath(plant)}
      name={plantMetadataName(plant)}
      description={plantMetadataDescription(plant)}
    />
  );

  if (isEditing) {
    if (!plantForEditQuery.data) {
      return (
        <>
          {metadata}
          {plantForEditQuery.isError ? (
            <ErrorResponse
              error={plantForEditQuery.error}
              onRetry={() => void plantForEditQuery.refetch()}
            />
          ) : (
            <Loader labelKey="common.loading" />
          )}
        </>
      );
    }

    return (
      <div className="plant-detail">
        {metadata}
        <SectionErrorBoundary section="plant.hero">
          <PlantDetailStickyHeader plant={plant} isEditing={true} />
        </SectionErrorBoundary>
        <Suspense fallback={<Loader labelKey="common.loading" />}>
          <PlantInlineEditForm
            key={plantForEditQuery.data.etag}
            plant={plantForEditQuery.data.plant}
            etag={plantForEditQuery.data.etag}
            onCancel={() => setIsEditing(false)}
            onSuccess={(updated) => {
              setIsEditing(false);
              if (plantPath(updated) === plantPath(plant)) {
                void plantQuery.refetch();
              } else {
                navigate(plantPath(updated), { replace: true });
              }
            }}
            onReload={() => {
              void plantForEditQuery.refetch();
            }}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="plant-detail">
      {metadata}
      <SectionErrorBoundary section="plant.hero">
        <PlantDetailStickyHeader
          plant={plant}
          onEdit={() => setIsEditing(true)}
          onDelete={handleOpenDeleteModal}
          onExport={() => setIsExportOpen(true)}
          isDeleting={deleteMutation.isPending}
          isEditing={false}
        />
        <PlantHero plant={plant} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.calendar">
        <PlantCalendar
          plant={plant}
          hemisphere={hemisphere}
          onHemisphereChange={setHemisphere}
        />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.quickFacts">
        <QuickFacts plant={plant} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.safety">
        <PlantSafety safety={readPlantSafety(plant)} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.cultivation">
        <PlantCultivation plant={plant} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.thermal">
        <PlantThermalSection thermal={plant.phenology.thermal} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.ecology">
        <PlantEcology plant={plant} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.pests">
        <PlantPestsSection anomalies={plant.anomalies} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.relations">
        <PlantRelationsSection
          plantId={plant.id}
          currentPlantName={plant.identity.name.primary}
        />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.notes">
        <PlantNotes plant={plant} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="plant.resources">
        <PlantResources plant={plant} />
      </SectionErrorBoundary>

      <PlantDeleteConfirmModal
        isOpen={isDeleteModalOpen}
        plantName={plant.identity.name.primary}
        onConfirm={handleConfirmDelete}
        onCancel={handleCloseDeleteModal}
        isDeleting={deleteMutation.isPending}
        isConflict={isDeleteConflict}
        onReload={handleReloadConflict}
      />

      <PlantPdfExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        plant={plant}
      />
    </div>
  );
}

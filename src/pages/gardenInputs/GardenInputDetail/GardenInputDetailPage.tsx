import { useContext, useState } from 'react';
import { useParams } from 'react-router-dom';

import { t } from '../../../i18n/core/t';
import { AuthContext } from '../../../shared/auth/authContextDef';
import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../shared/components/Loader/Loader';
import { NotFound } from '../../../shared/components/NotFound/NotFound';
import { SectionErrorBoundary } from '../../../shared/components/SectionErrorBoundary/SectionErrorBoundary';
import { reportRejection } from '../../../shared/observability/reportRejection';
import { useReportedNavigate } from '../../../shared/observability/useReportedNavigate';
import { getDetailViewState } from '../../../shared/reactQuery/detailViewState';
import { gardenInputKeys } from '../../../shared/reactQuery/gardenInputKeys';
import { useGardenInputRoleScope } from '../../../shared/reactQuery/useGardenInputRoleScope';
import { RecordMetadata } from '../../../shared/seo/RecordMetadata';
import { gardenInputPath } from '../../../shared/seo/recordPaths';
import { usePrimaryRecordAddress } from '../../../shared/seo/usePrimaryRecordAddress';
import { capitalizeFirstLetter } from '../../../shared/utils/capitalizeFirstLetter';
import { useGardenInput } from '../hooks/useGardenInput';
import { useGardenInputForEdit } from '../hooks/useGardenInputForEdit';
import GardenInputDeleteDialog from './components/GardenInputDeleteDialog';
import { GardenInputDetailEditView } from './components/GardenInputDetailEditView';
import GardenInputHero from './components/GardenInputHero';
import { GardenInputIndicatedAnomalies } from './components/GardenInputIndicatedAnomalies';
import { GardenInputResources } from './components/GardenInputResources';
import RecipeCard from './components/RecipeCard';

import './gardenInputDetail.css';

export default function GardenInputDetailPage() {
  const { slug } = useParams();
  const navigate = useReportedNavigate('garden-input-detail');
  const auth = useContext(AuthContext);
  const isEditor = auth?.isEditor ?? false;
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false);
  const [prevSlug, setPrevSlug] = useState<string | undefined>(slug);

  if (prevSlug !== slug) {
    setPrevSlug(slug);
    setIsEditing(false);
    setIsDeleteOpen(false);
  }

  const query = useGardenInput(slug);
  const gardenInput = query.data;
  const forEditQuery = useGardenInputForEdit(
    gardenInput?.id,
    isEditor || isEditing
  );
  const viewState = getDetailViewState(slug, query);
  const scope = useGardenInputRoleScope();

  usePrimaryRecordAddress({
    routeKey: slug,
    primary: gardenInput && {
      key: gardenInput.slug,
      path: gardenInputPath(gardenInput.slug)
    },
    query,
    toQueryKey: (key) => gardenInputKeys.detail(key, scope),
    isEditing
  });

  if (viewState === 'notFound') {
    return (
      <NotFound
        titleKey="notFound.gardenInput.title"
        messageKey="notFound.gardenInput.message"
        backTo="/garden-inputs"
        backLabelKey="notFound.backToGardenInputs"
      />
    );
  }

  if (viewState === 'error') {
    return (
      <ErrorResponse
        error={query.error}
        onRetry={() => {
          query.refetch().catch(reportRejection('garden-input-detail'));
        }}
      />
    );
  }

  if (!gardenInput) {
    return <Loader labelKey="gardenInput.detail.loading" />;
  }

  const metadata = (
    <RecordMetadata
      path={gardenInputPath(gardenInput.slug)}
      name={capitalizeFirstLetter(gardenInput.name)}
      description={gardenInput.description}
    />
  );

  if (isEditing) {
    return (
      <>
        {metadata}
        <GardenInputDetailEditView
          fallbackGardenInput={gardenInput}
          forEditQuery={forEditQuery}
          onCancel={() => setIsEditing(false)}
          onSuccess={() => {
            setIsEditing(false);
            query.refetch().catch(reportRejection('garden-input-detail'));
          }}
        />
      </>
    );
  }

  const recipes = gardenInput.recipes ?? [];
  const resolveEtag = async () => {
    if (forEditQuery.data?.etag) {
      return forEditQuery.data.etag;
    }
    const refetched = await forEditQuery.refetch();
    return refetched.data?.etag;
  };

  return (
    <article className="garden-input-detail">
      {metadata}
      <SectionErrorBoundary section="gardenInput.hero">
        <GardenInputHero
          gardenInput={gardenInput}
          onEdit={isEditor ? () => setIsEditing(true) : undefined}
          onDelete={isEditor ? () => setIsDeleteOpen(true) : undefined}
        />
      </SectionErrorBoundary>

      <SectionErrorBoundary section="gardenInput.indicatedAnomalies">
        <GardenInputIndicatedAnomalies inputSlug={gardenInput.slug} />
      </SectionErrorBoundary>

      <section className="garden-input-detail__recipes">
        <h2 className="garden-input-detail__recipes-heading">
          {t('gardenInput.detail.recipes_title')}
        </h2>

        {recipes.length === 0 ? (
          <p className="garden-input-detail__commercial-notice">
            {t('gardenInput.detail.recipes_commercial_guidance')}
          </p>
        ) : (
          <div className="garden-input-detail__recipes-list">
            {recipes.map((recipe, idx) => (
              <RecipeCard key={`${recipe.name}-${idx}`} recipe={recipe} />
            ))}
          </div>
        )}
      </section>

      <SectionErrorBoundary section="gardenInput.resources">
        <GardenInputResources resources={gardenInput.resources} />
      </SectionErrorBoundary>

      {isEditor && (
        <GardenInputDeleteDialog
          isOpen={isDeleteOpen}
          slug={gardenInput.slug}
          name={gardenInput.name}
          resolveEtag={resolveEtag}
          onClose={() => setIsDeleteOpen(false)}
          onDeleted={() => {
            setIsDeleteOpen(false);
            navigate('/garden-inputs');
          }}
          onReload={() => {
            query.refetch().catch(reportRejection('garden-input-detail'));
            forEditQuery
              .refetch()
              .catch(reportRejection('garden-input-detail'));
          }}
        />
      )}
    </article>
  );
}

import { lazy, startTransition, Suspense, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useReportedNavigate } from '../../../shared/observability/useReportedNavigate';

import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../shared/components/Loader/Loader';
import { NotFound } from '../../../shared/components/NotFound/NotFound';
import { SectionErrorBoundary } from '../../../shared/components/SectionErrorBoundary/SectionErrorBoundary';
import { getDetailViewState } from '../../../shared/reactQuery/detailViewState';
import { familyKeys } from '../../../shared/reactQuery/familyKeys';
import { RecordMetadata } from '../../../shared/seo/RecordMetadata';
import { familyPath } from '../../../shared/seo/recordPaths';
import { usePrimaryRecordAddress } from '../../../shared/seo/usePrimaryRecordAddress';
import { capitalizeFirstLetter } from '../../../shared/utils/capitalizeFirstLetter';

import { useFamily } from '../hooks/useFamily';
import { useFamilyForEdit } from '../hooks/useFamilyForEdit';
import { useFamilyPlants } from '../hooks/useFamilyPlants';

import { FamilyHero } from './components/FamilyHero';
import FamilyInfo from './components/FamilyInfo';
import FamilyPlants from './components/FamilyPlants';

import './familyDetail.css';

const FamilyInlineEditForm = lazy(() =>
  import('./components/FamilyInlineEditForm').then((m) => ({
    default: m.FamilyInlineEditForm
  }))
);

export default function FamilyDetail() {
  const { id } = useParams();
  const navigate = useReportedNavigate('family-detail');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [prevId, setPrevId] = useState<string | undefined>(id);

  if (prevId !== id) {
    setPrevId(id);
    if (isEditing) {
      setIsEditing(false);
    }
  }

  const familyQuery = useFamily(id);
  const family = familyQuery.data;
  const familyForEditQuery = useFamilyForEdit(family?.id, isEditing);
  const plantsQuery = useFamilyPlants(family?.id);
  const viewState = getDetailViewState(id, familyQuery);

  usePrimaryRecordAddress({
    routeKey: id,
    primary: family && { key: family.slug, path: familyPath(family.slug) },
    query: familyQuery,
    toQueryKey: familyKeys.detail,
    isEditing
  });

  if (viewState === 'notFound') {
    return (
      <NotFound
        titleKey="notFound.family.title"
        messageKey="notFound.family.message"
        backTo="/families"
        backLabelKey="notFound.backToFamilies"
      />
    );
  }

  if (!family) {
    return viewState === 'error' ? (
      <ErrorResponse
        error={familyQuery.error}
        onRetry={() => void familyQuery.refetch()}
      />
    ) : (
      <Loader labelKey="family.detail.loading" />
    );
  }

  const metadata = (
    <RecordMetadata
      path={familyPath(family.slug)}
      name={capitalizeFirstLetter(family.name)}
      description={family.shortDescription}
    />
  );

  if (isEditing) {
    if (!familyForEditQuery.data) {
      return (
        <>
          {metadata}
          {familyForEditQuery.isError ? (
            <ErrorResponse
              error={familyForEditQuery.error}
              onRetry={() => void familyForEditQuery.refetch()}
            />
          ) : (
            <Loader labelKey="common.loading" />
          )}
        </>
      );
    }

    return (
      <div className="family-detail">
        {metadata}
        <SectionErrorBoundary section="family.hero">
          <FamilyHero family={family} isEditing={true} />
        </SectionErrorBoundary>
        <Suspense fallback={<Loader labelKey="common.loading" />}>
          <FamilyInlineEditForm
            key={familyForEditQuery.data.etag}
            family={familyForEditQuery.data.family}
            etag={familyForEditQuery.data.etag}
            onCancel={() => setIsEditing(false)}
            onSuccess={(updated) => {
              if (updated.slug !== family.slug) {
                startTransition(() => {
                  setIsEditing(false);
                  navigate(familyPath(updated.slug), { replace: true });
                });
              } else {
                setIsEditing(false);
                void familyQuery.refetch();
              }
            }}
            onReload={() => {
              void familyForEditQuery.refetch();
            }}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="family-detail">
      {metadata}
      <SectionErrorBoundary section="family.hero">
        <FamilyHero
          family={family}
          onEdit={() => setIsEditing(true)}
          isEditing={false}
        />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="family.info">
        <FamilyInfo family={family} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="family.plants">
        <FamilyPlants family={family} query={plantsQuery} />
      </SectionErrorBoundary>
    </div>
  );
}

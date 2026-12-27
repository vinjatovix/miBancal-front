import { useContext, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../shared/components/Loader/Loader';
import { NotFound } from '../../../shared/components/NotFound/NotFound';
import { SectionErrorBoundary } from '../../../shared/components/SectionErrorBoundary/SectionErrorBoundary';
import { AuthContext } from '../../../shared/auth/authContextDef';
import { anomalyKeys } from '../../../shared/reactQuery/anomalyKeys';
import { getDetailViewState } from '../../../shared/reactQuery/detailViewState';
import { useAnomalyRoleScope } from '../../../shared/reactQuery/useAnomalyRoleScope';
import { RecordMetadata } from '../../../shared/seo/RecordMetadata';
import { anomalyPath } from '../../../shared/seo/recordPaths';
import { usePrimaryRecordAddress } from '../../../shared/seo/usePrimaryRecordAddress';
import { capitalizeFirstLetter } from '../../../shared/utils/capitalizeFirstLetter';
import { useAnomaly } from '../hooks/useAnomaly';
import { useAnomalyForEdit } from '../hooks/useAnomalyForEdit';

import { AnomalyDeleteDialog } from './components/AnomalyDeleteDialog';
import { AnomalyHero } from './components/AnomalyHero';
import { AnomalyDetailStickyHeader } from './components/AnomalyDetailStickyHeader';
import { AnomalyInlineEditForm } from './components/AnomalyInlineEditForm';
import { AnomalySections } from './components/AnomalySections';
import { AnomalyConfusedWith } from './components/AnomalyConfusedWith';
import { AnomalyResources } from './components/AnomalyResources';
import { AnomalyRiskSeasonSection } from './components/AnomalyRiskSeasonSection';

import './anomalyDetail.css';

export default function AnomalyDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const isEditor = useContext(AuthContext)?.isEditor ?? false;
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState<boolean>(false);
  const [prevSlug, setPrevSlug] = useState<string | undefined>(slug);

  if (prevSlug !== slug) {
    setPrevSlug(slug);
    setIsEditing(false);
    setIsDeleteOpen(false);
  }

  const anomalyQuery = useAnomaly(slug);
  const anomaly = anomalyQuery.data;
  const forEditQuery = useAnomalyForEdit(anomaly?.id, isEditing || isEditor);
  const viewState = getDetailViewState(slug, anomalyQuery);
  const scope = useAnomalyRoleScope();

  usePrimaryRecordAddress({
    routeKey: slug,
    primary: anomaly && { key: anomaly.slug, path: anomalyPath(anomaly.slug) },
    query: anomalyQuery,
    toQueryKey: (key) => anomalyKeys.detail(key, scope),
    isEditing
  });

  const reload = () => {
    void anomalyQuery.refetch();
    void forEditQuery.refetch();
  };

  const resolveEtag = async () =>
    forEditQuery.data?.etag ?? (await forEditQuery.refetch()).data?.etag;

  if (viewState === 'notFound') {
    return (
      <NotFound
        titleKey="notFound.anomaly.title"
        messageKey="notFound.anomaly.message"
        backTo="/anomalies"
        backLabelKey="notFound.backToAnomalies"
      />
    );
  }

  if (!anomaly) {
    return viewState === 'error' ? (
      <ErrorResponse
        error={anomalyQuery.error}
        onRetry={() => void anomalyQuery.refetch()}
      />
    ) : (
      <Loader labelKey="anomaly.detail.loading" />
    );
  }

  const metadata = (
    <RecordMetadata
      path={anomalyPath(anomaly.slug)}
      name={capitalizeFirstLetter(anomaly.name)}
      description={anomaly.description}
    />
  );

  if (isEditing) {
    if (!forEditQuery.data) {
      return (
        <>
          {metadata}
          {forEditQuery.isError ? (
            <ErrorResponse
              error={forEditQuery.error}
              onRetry={() => void forEditQuery.refetch()}
            />
          ) : (
            <Loader labelKey="common.loading" />
          )}
        </>
      );
    }

    return (
      <div className="anomaly-detail">
        {metadata}
        <SectionErrorBoundary section="anomaly.hero">
          <AnomalyDetailStickyHeader anomaly={anomaly} isEditing={true} />
        </SectionErrorBoundary>
        <AnomalyInlineEditForm
          key={forEditQuery.data.etag}
          anomaly={forEditQuery.data.anomaly}
          etag={forEditQuery.data.etag}
          onCancel={() => setIsEditing(false)}
          onSuccess={() => {
            setIsEditing(false);
            void anomalyQuery.refetch();
          }}
          onReload={reload}
        />
      </div>
    );
  }

  return (
    <div className="anomaly-detail">
      {metadata}
      <SectionErrorBoundary section="anomaly.hero">
        <AnomalyHero
          anomaly={anomaly}
          onEdit={() => setIsEditing(true)}
          onDelete={() => setIsDeleteOpen(true)}
        />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="anomaly.confusedWith">
        <AnomalyConfusedWith slugs={anomaly.confusedWith} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="anomaly.riskSeason">
        <AnomalyRiskSeasonSection anomaly={anomaly} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="anomaly.sections">
        <AnomalySections anomaly={anomaly} />
      </SectionErrorBoundary>
      <SectionErrorBoundary section="anomaly.resources">
        <AnomalyResources resources={anomaly.resources} />
      </SectionErrorBoundary>
      <AnomalyDeleteDialog
        isOpen={isDeleteOpen}
        slug={anomaly.slug}
        name={anomaly.name}
        resolveEtag={resolveEtag}
        onClose={() => setIsDeleteOpen(false)}
        onDeleted={() => navigate('/anomalies')}
        onReload={() => {
          setIsDeleteOpen(false);
          reload();
        }}
      />
    </div>
  );
}

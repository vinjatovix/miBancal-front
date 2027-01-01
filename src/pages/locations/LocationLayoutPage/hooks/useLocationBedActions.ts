import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { useBedForEdit } from '../../../beds/hooks/useBedForEdit';
import { useBedMutations } from '../../../beds/hooks/useBedMutations';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { useToast } from '../../../../shared/toast/useToast';
import { t } from '../../../../i18n/core/t';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';

export interface UseLocationBedActionsParams {
  readonly locationId: string;
  readonly isPosition?: boolean;
  readonly selectedBed?: ResolvedBed;
  readonly onDeselectBed: () => void;
  readonly onSelectBed: (bedId: string) => void;
  readonly isLocked: () => boolean;
}

export function useLocationBedActions({
  locationId,
  selectedBed,
  onDeselectBed,
  onSelectBed,
  isLocked
}: UseLocationBedActionsParams) {
  const queryClient = useQueryClient();
  const { showSuccessToast, showErrorToast } = useToast();
  const { remove } = useBedMutations();
  const [searchParams, setSearchParams] = useSearchParams();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const changeEditOpen = useCallback(
    (isOpen: boolean) => {
      if (!isOpen || !isLocked()) setIsEditOpen(isOpen);
    },
    [isLocked]
  );
  const changeDeleteOpen = useCallback(
    (isOpen: boolean) => {
      if (!isOpen || !isLocked()) setIsDeleteOpen(isOpen);
    },
    [isLocked]
  );

  const selectedBedId = selectedBed?.id ?? null;
  const bedParam = searchParams.get('bed');

  useEffect(() => {
    if (bedParam) onSelectBed(bedParam);
  }, [bedParam, onSelectBed]);

  const { bed: selectedBedDetail, etag: selectedBedEtag } =
    useBedForEdit(selectedBedId);

  const canDeleteSelectedBed = selectedBedDetail?.plantInstances.length === 0;

  const handleDeselectBed = useCallback(() => {
    onDeselectBed();
    if (searchParams.has('bed')) {
      setSearchParams(
        (prev) => {
          prev.delete('bed');
          return prev;
        },
        { replace: true }
      );
    }
  }, [onDeselectBed, searchParams, setSearchParams]);

  const refreshLayout = useCallback(
    () =>
      void queryClient.invalidateQueries({
        queryKey: locationKeys.layout(locationId)
      }),
    [locationId, queryClient]
  );

  const handleBedCreated = useCallback(
    (newBedId: string) => {
      refreshLayout();
      setSearchParams(
        (prev) => {
          prev.set('bed', newBedId);
          return prev;
        },
        { replace: true }
      );
    },
    [refreshLayout, setSearchParams]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!selectedBedId || !selectedBedEtag) return;
    try {
      await remove.mutateAsync({
        id: selectedBedId,
        etag: selectedBedEtag,
        locationId
      });
      showSuccessToast(
        t('bed.delete.success', { name: selectedBed?.name ?? '' })
      );
      changeDeleteOpen(false);
      handleDeselectBed();
    } catch (error) {
      showErrorToast(error, t('bed.delete.error'));
    }
  }, [
    selectedBedId,
    selectedBedEtag,
    locationId,
    selectedBed,
    remove,
    showSuccessToast,
    showErrorToast,
    handleDeselectBed,
    changeDeleteOpen
  ]);

  return {
    refreshLayout,
    isEditOpen,
    setIsEditOpen: changeEditOpen,
    isDeleteOpen,
    setIsDeleteOpen: changeDeleteOpen,
    canDeleteSelectedBed,
    isDeletingBed: remove.isPending,
    handleDeselectBed,
    handleBedCreated,
    handleConfirmDelete,
    dialogProps: {
      isEditOpen,
      isDeleteOpen,
      isDeleting: remove.isPending,
      onCloseEdit: () => changeEditOpen(false),
      onCloseDelete: () => changeDeleteOpen(false),
      onConfirmDelete: () => void handleConfirmDelete()
    }
  };
}

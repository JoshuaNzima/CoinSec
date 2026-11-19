import { useCallback, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { checkpointRoutes } from './checkpointRoutes';
import { EMPTY_CHECKPOINT_FORM } from './checkpointTypes';
import type { CheckpointRow } from './checkpointTypes';

// ===================================================================
// Checkpoint create/edit/delete forms (master Wave 3.1, Control Room)
// ===================================================================
// The two Inertia forms, the geolocation helper and the per-action loading and
// error channels the page body used to own inline. Keeping them here is what
// lets the page be a shell and lets the two form dialogs share one component.
//
// One behaviour is corrected from the original: the dialogs now close on
// success, not on `onFinish`. The old code closed them on finish, which fired
// after a validation error too - so a rejected save shut the dialog and threw
// the error message away. On error the dialog now stays open and shows it.
// ===================================================================

export function useCheckpointForms() {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const addForm = useForm({ ...EMPTY_CHECKPOINT_FORM });
  const editForm = useForm({ ...EMPTY_CHECKPOINT_FORM });

  const setLoadingState = useCallback((key: string, value: boolean) => {
    setLoading((previous) => ({ ...previous, [key]: value }));
  }, []);

  const setErrorState = useCallback((key: string, value: string) => {
    setErrors((previous) => ({ ...previous, [key]: value }));
    if (value) {
      setTimeout(() => setErrors((previous) => ({ ...previous, [key]: '' })), 5000);
    }
  }, []);

  const useCurrentLocation = useCallback(
    (target: 'add' | 'edit') => {
      if (!navigator.geolocation) {
        setGeoError('Geolocation not supported');
        return;
      }
      setGeoLoading(true);
      setGeoError(null);

      const form = target === 'add' ? addForm : editForm;
      navigator.geolocation.getCurrentPosition(
        (position) => {
          form.setData('latitude', position.coords.latitude.toFixed(6));
          form.setData('longitude', position.coords.longitude.toFixed(6));
          setGeoLoading(false);
        },
        () => {
          setGeoError('Unable to get current location');
          setGeoLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
      );
    },
    [addForm, editForm],
  );

  const prepareEdit = useCallback(
    (checkpoint: CheckpointRow) => {
      editForm.setData({
        client_site_id: String(checkpoint.site?.id ?? ''),
        name: checkpoint.name,
        type: checkpoint.type,
        description: checkpoint.description || '',
        is_active: checkpoint.is_active,
        requires_photo: checkpoint.requires_photo,
        scan_radius_meters: checkpoint.scan_radius_meters,
        latitude: checkpoint.latitude != null ? String(checkpoint.latitude) : '',
        longitude: checkpoint.longitude != null ? String(checkpoint.longitude) : '',
      });
    },
    [editForm],
  );

  const submitAdd = useCallback(
    (onSuccess: () => void) => {
      setLoadingState('add', true);
      setErrorState('add', '');
      addForm.post(checkpointRoutes.store(), {
        preserveScroll: true,
        onFinish: () => setLoadingState('add', false),
        onSuccess: () => {
          addForm.reset();
          onSuccess();
        },
        onError: (validationErrors) =>
          setErrorState('add', Object.values(validationErrors)[0] || 'Failed to create checkpoint'),
      });
    },
    [addForm, setErrorState, setLoadingState],
  );

  const submitEdit = useCallback(
    (id: number, onSuccess: () => void) => {
      setLoadingState('edit', true);
      setErrorState('edit', '');
      editForm.put(checkpointRoutes.update(id), {
        preserveScroll: true,
        onFinish: () => setLoadingState('edit', false),
        onSuccess: () => onSuccess(),
        onError: (validationErrors) =>
          setErrorState('edit', Object.values(validationErrors)[0] || 'Failed to update checkpoint'),
      });
    },
    [editForm, setErrorState, setLoadingState],
  );

  const removeCheckpoint = useCallback(
    (id: number, onSuccess: () => void) => {
      setLoadingState('delete', true);
      setErrorState('delete', '');
      router.delete(checkpointRoutes.destroy(id), {
        preserveScroll: true,
        onFinish: () => setLoadingState('delete', false),
        onSuccess: () => onSuccess(),
        onError: (validationErrors) =>
          setErrorState('delete', Object.values(validationErrors)[0] || 'Failed to delete checkpoint'),
      });
    },
    [setErrorState, setLoadingState],
  );

  return {
    addForm,
    editForm,
    loading,
    errors,
    geoLoading,
    geoError,
    useCurrentLocation,
    prepareEdit,
    submitAdd,
    submitEdit,
    removeCheckpoint,
  };
}

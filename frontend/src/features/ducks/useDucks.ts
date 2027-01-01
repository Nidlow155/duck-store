import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { duckApi, type DuckChanges } from '../../api/ducks';
import { sessionKey } from '../auth/useSession';

const queryKey = ['ducks'];

export const useDucks = () => useQuery({ queryKey, queryFn: duckApi.list });

/** Runs a change, then reloads the list so the table shows the server's data and order. */
function useDuckMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: (error) => {
      // The session ended, so let the page show that the user is logged out.
      if (error instanceof ApiError && error.status === 401) {
        return queryClient.invalidateQueries({ queryKey: sessionKey });
      }
    },
  });
}

export const useCreateDuck = () => useDuckMutation(duckApi.create);

export const useUpdateDuck = () =>
  useDuckMutation(({ id, changes }: { id: number; changes: DuckChanges }) =>
    duckApi.update(id, changes),
  );

export const useDeleteDuck = () => useDuckMutation(duckApi.remove);

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { duckApi, type DuckChanges } from '../../api/ducks';

const queryKey = ['ducks'];

export const useDucks = () => useQuery({ queryKey, queryFn: duckApi.list });

/** Runs a change, then reloads the list so the table shows the server's data and order. */
function useDuckMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
}

export const useCreateDuck = () => useDuckMutation(duckApi.create);

export const useUpdateDuck = () =>
  useDuckMutation(({ id, changes }: { id: number; changes: DuckChanges }) =>
    duckApi.update(id, changes),
  );

export const useDeleteDuck = () => useDuckMutation(duckApi.remove);

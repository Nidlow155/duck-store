import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../../api/auth';

export const sessionKey = ['session'];

/** The logged-in user, null when logged out, or undefined while loading. */
export const useSession = () => useQuery({ queryKey: sessionKey, queryFn: authApi.session }).data;

export function useLogIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logIn,
    onSuccess: (user) => queryClient.setQueryData(sessionKey, user),
  });
}

export function useLogOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.logOut,
    onSuccess: () => queryClient.setQueryData(sessionKey, null),
  });
}

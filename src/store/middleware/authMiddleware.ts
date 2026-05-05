import { supabase } from '@/lib/supabase';
import { setAuth, clearAuth, setLoading } from '../slices/authSlice';
import type { AppDispatch } from '../index';

export const initializeAuth = async (dispatch: AppDispatch) => {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data: profile } = await supabase
        .from('users')
        .select('id, username, email, avatar')
        .eq('id', session.user.id)
        .single();

      if (profile) {
        dispatch(setAuth({ user: profile }));
      } else {
        dispatch(clearAuth());
      }
    } else {
      dispatch(setLoading(false));
    }
  } catch {
    dispatch(clearAuth());
  }
};

export const login = async (dispatch: AppDispatch, email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('id, username, email, avatar')
    .eq('id', data.user.id)
    .single();

  if (profileError) throw new Error(profileError.message);

  dispatch(setAuth({ user: profile }));
  return data;
};

export const signup = async (
  dispatch: AppDispatch,
  username: string,
  email: string,
  password: string
) => {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  });
  if (error) throw new Error(error.message);

  // Auto-login after registration
  return login(dispatch, email, password);
};

export const signOut = async (dispatch: AppDispatch) => {
  await supabase.auth.signOut();
  dispatch(clearAuth());
};

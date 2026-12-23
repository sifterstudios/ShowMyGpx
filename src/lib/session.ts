import { createContext, useContext } from 'react';
import type { Session } from '@supabase/supabase-js';

/** undefined while the stored session is being read, null when signed out. */
export const SessionContext = createContext<Session | null | undefined>(undefined);
export const useSession = () => useContext(SessionContext);

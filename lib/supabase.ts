import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const supabaseUrl = 'https://xfcitulwscbeswkjxwsu.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmY2l0dWx3c2NiZXN3a2p4d3N1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NTQzNzYsImV4cCI6MjA4ODMzMDM3Nn0.wewg1SP8fTvq1JGTeze8oiEajwc9nJytTBiErlyQWRw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: {
      getItem: (key: string) => SecureStore.getItemAsync(key),
      setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
      removeItem: (key: string) => SecureStore.deleteItemAsync(key),
    },
  },
});

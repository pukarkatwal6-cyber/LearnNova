import {createClient} from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL?.trim();
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
let client=null;
try{
 if(url&&key?.startsWith('sb_publishable_')&&/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) client=createClient(url,key);
}catch{ /* Unconfigured builds keep guest mode available. */ }
export const supabase=client;

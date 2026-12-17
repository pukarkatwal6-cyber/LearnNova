import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({plugins:[react()],base:'./',server:{watch:{ignored:['**/.v8-check','**/.v8-check/**']},proxy:{'/api':'http://127.0.0.1:4000'}}});

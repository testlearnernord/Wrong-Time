import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'*.spec.ts',workers:1,timeout:120_000,
  use:{
    baseURL:'http://127.0.0.1:4173',viewport:{width:1366,height:900},
    launchOptions:{executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']}
  },
  webServer:{command:'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI,timeout:30000}
});

import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
  testDir:'./tests/e2e',
  timeout:30_000,
  use:{baseURL:process.env.TEST_URL??'http://localhost:3001',trace:'retain-on-failure'},
  // uses the dev server if it's already up, otherwise starts one
  webServer:process.env.TEST_URL ? undefined : {command:'npm run dev -- --port 3001',url:'http://localhost:3001',reuseExistingServer:true},
  projects:[
    {name:'desktop',use:{...devices['Desktop Chrome'],channel:'chrome',viewport:{width:1440,height:1000}}},
    {name:'mobile',use:{...devices['iPhone 13'],channel:'chrome',defaultBrowserType:'chromium'}},
  ],
});

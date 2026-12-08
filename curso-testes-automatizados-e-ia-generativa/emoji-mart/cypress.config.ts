import { spawn } from "node:child_process";
import { request } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "cypress";

const apiUrl = "http://localhost:3001";
const appUrl = "http://localhost:5173";
const projectDirectory = dirname(fileURLToPath(import.meta.url));
const apiDirectory = resolve(projectDirectory, "../server");
let apiProcess: ReturnType<typeof spawn> | undefined;
let appProcess: ReturnType<typeof spawn> | undefined;

const isUrlReady = (url: string) =>
  new Promise<boolean>((resolveRequest) => {
    const healthRequest = request(url, (response) => {
      response.resume();
      resolveRequest(response.statusCode === 200);
    });

    healthRequest.setTimeout(500, () => {
      healthRequest.destroy();
      resolveRequest(false);
    });
    healthRequest.once("error", () => resolveRequest(false));
    healthRequest.end();
  });

const ensureApiIsRunning = async () => {
  if (await isUrlReady(`${apiUrl}/customers`)) return;

  apiProcess = spawn(process.execPath, ["server.js"], {
    cwd: apiDirectory,
    env: { ...process.env, NODE_OPTIONS: "" },
    stdio: "inherit",
  });

  let startupError: Error | undefined;
  apiProcess.once("error", (error) => {
    startupError = error;
  });

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (startupError) {
      throw new Error(`Could not start the API server: ${startupError.message}`);
    }
    if (apiProcess.exitCode !== null) {
      throw new Error(`The API server exited with code ${apiProcess.exitCode} during startup.`);
    }
    if (await isUrlReady(`${apiUrl}/customers`)) return;
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
  }

  apiProcess.kill();
  throw new Error(`The API server did not become ready at ${apiUrl} within 15 seconds.`);
};

const ensureAppIsRunning = async () => {
  if (await isUrlReady(`${appUrl}/`)) return;

  appProcess = spawn(
    process.execPath,
    [
      resolve(projectDirectory, "node_modules/vite/bin/vite.js"),
      "--host",
      "127.0.0.1",
      "--port",
      "5173",
      "--strictPort",
    ],
    {
      cwd: projectDirectory,
      env: process.env,
      stdio: "inherit",
    },
  );

  let startupError: Error | undefined;
  appProcess.once("error", (error) => {
    startupError = error;
  });

  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (startupError) {
      throw new Error(`Could not start the Emoji Mart app: ${startupError.message}`);
    }
    if (appProcess.exitCode !== null) {
      throw new Error(`The Emoji Mart app exited with code ${appProcess.exitCode} during startup.`);
    }
    if (await isUrlReady(`${appUrl}/`)) return;
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
  }

  appProcess.kill();
  throw new Error(`The Emoji Mart app did not become ready at ${appUrl} within 15 seconds.`);
};

process.once("exit", () => {
  apiProcess?.kill();
  appProcess?.kill();
});

export default defineConfig({
  env: {
    apiUrl,
  },
  e2e: {
    baseUrl: appUrl,
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
    fixturesFolder: false,
    supportFile: "cypress/support/e2e.ts",
    testIsolation: true,
    setupNodeEvents: async (_on, config) => {
      if (config.env.testTarget === "api") {
        await ensureApiIsRunning();
      } else if (config.env.testTarget === "ui") {
        await ensureAppIsRunning();
      } else {
        await ensureApiIsRunning();
        await ensureAppIsRunning();
      }
      return config;
    },
  },
  component: {
    devServer: {
      framework: "react",
      bundler: "vite",
    },
    specPattern: [
      "cypress/component/**/*.cy.{js,jsx,ts,tsx}",
      "src/**/*.cy.{js,jsx,ts,tsx}",
    ],
    supportFile: false,
  },
});

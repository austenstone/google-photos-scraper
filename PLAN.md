# Implementation Plan: Google Photos Scraper

## Overview

This plan outlines the steps to convert the existing `photos.js` script into a TypeScript project, set up a professional development workflow with Git and GitHub Actions for CI/CD, and publish it to the npm registry to be accessible via `npx`.

## Requirements

1.  **Source Control**: The project must be initialized as a Git repository.
2.  **TypeScript Conversion**: The JavaScript code should be migrated to TypeScript for better type safety and maintainability.
3.  **Package Management**: The project must have a `package.json` to manage dependencies and scripts.
4.  **Executable**: The tool should be executable from the command line using `npx`.
5.  **CI/CD**: A continuous integration and deployment pipeline should be set up using GitHub Actions to automate testing, building, and publishing.
6.  **Publishing**: The package should be published to the public npm registry.

## Implementation Steps

### Phase 1: Project Initialization and TypeScript Migration

1.  **Initialize Git**:
    *   Initialize a new Git repository in the project folder.
    *   git init

2.  **Create `package.json`**:
    *   npm init
    *   Define properties like `name` (e.g., `google-photos-scraper`), `version`, `description`, `author`, and `license`.

3.  **Install Dependencies**:
    *   Install `typescript`, `playwright`, and `@types/node` as development dependencies.

4.  **Setup TypeScript Configuration**:
    *   tsc --init
    *   Create a `tsconfig.json` file in the root directory.
    *   Configure it to:
        *   Target a modern ECMAScript version (e.g., `ES2020`).
        *   Use the `CommonJS` module system.
        *   Enable `strict` mode for strong type-checking.
        *   Define an output directory (e.g., `dist`).
        *   Specify the root directory for source files (e.g., `src`).

5.  **Restructure and Convert to TypeScript**:
    *   Create a `src/` directory.
    *   Move `photos.js` to `src/photos.ts`.
    *   Update the code in `src/photos.ts` to use TypeScript features, such as adding type annotations for function parameters and variables.
    *   Ensure the shebang `#!/usr/bin/env node` is present at the top of `src/photos.ts`.

### Phase 2: Build System and `npx` Compatibility

1.  **Add Build Scripts to `package.json`**:
    *   Add a `build` script that runs the TypeScript compiler (`tsc`).
    *   Add a `start` script to run the compiled application (e.g., `node dist/photos.js`).

2.  **Enable `npx` Execution**:
    *   Add a `bin` field in `package.json` that maps a command name to the compiled entry point (e.g., `"google-photos-scraper": "dist/photos.js"`).
    *   Add a `files` array to `package.json` to specify which files should be included in the published package (e.g., `["dist"]`).

### Phase 3: CI/CD with GitHub Actions

1.  **Create CI Workflow**:
    *   Create a `.github/workflows/ci.yml` file.
    *   Configure the workflow to trigger on `push` events to the `main` branch and on `pull_request` events.
    *   The workflow job should:
        1.  Check out the code.
        2.  Set up Node.js.
        3.  Install dependencies (`npm install`).
        4.  Install Playwright browsers (`npx playwright install`).
        5.  Build the project (`npm run build`).

2.  **Create Publish Workflow**:
    *   Create a `.github/workflows/publish.yml` file.
    *   Configure the workflow to trigger when a new release is created on GitHub.
    *   The workflow job should perform the same steps as the CI workflow, but with an additional final step:
        1.  Publish the package to npm using `npm publish`. This step will require an `NPM_TOKEN` secret to be configured in the repository's settings.

## Testing

1.  **Local Build Verification**:
    *   Run `npm run build` locally.
    *   Verify that the `dist` directory is created and contains the compiled `photos.js` file without errors.

2.  **Local Execution Test**:
    *   Run the script against the test album: `node dist/photos.js https://photos.app.goo.gl/wM3RFLCeb1qrjVzy9`.
    *   Confirm that it successfully scrapes the photo URLs and saves them to the output files.

3.  **`npx` Execution Test**:
    *   **Post-Publishing**:
        *   After publishing the package to npm, run `npx google-photos-scraper https://photos.app.goo.gl/wM3RFLCeb1qrjVzy9` on a machine where the package is not installed locally.
        *   Confirm it downloads and runs the package correctly.

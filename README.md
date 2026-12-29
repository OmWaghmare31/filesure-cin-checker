# FileSure · CIN & LLPIN Checker

Live Demo: https://filesure-cin-checker-mauve.vercel.app

FileSure checks Indian CIN and LLPIN format and structure offline. It does not verify live MCA master data or company active status.

## Features

- Bulk checking with character-position errors and an interactive character anatomy breakdown
- Excel header handling and paste hints for quotes, commas and multiple columns
- Duplicate tagging with original line references and pagination at 50 rows
- Sample loading with confirmation before replacing existing text
- Stale-result export and copy lock until codes are rechecked
- Copy valid or invalid entries and export results as CSV
- Responsive layout for desktop and mobile

## Tech stack

Vite, React, TypeScript, Tailwind CSS and Vitest. Inter and JetBrains Mono are bundled locally.

## Architecture

```text
src/
  App.tsx                 Application state and layout
  components/             UI components
  data/
    stateCodes.ts         State and UT lookup map
    companyTypes.ts       Company type lookup map
  types/
    checker.ts            Shared TypeScript types
  lib/
    parser.ts             Pure parsing and validation
    exportCsv.ts          CSV generation
    sampleData.ts         Demo input
    parser.test.ts        Parser and CSV tests
```

## Design decisions and limitations

- Checks run in the browser with no backend or database, providing immediate feedback and keeping pasted data on the device.
- Five-digit NIC codes are checked structurally without a full NIC 2008 master table. Unconfirmed historical and regional codes are labelled as provisional.
- Duplicate rows remain in their original order and are tagged. Surrounding quotes and trailing commas are flagged rather than silently rewritten.
- CSV export includes standard RFC 4180 escaping. Spreadsheet formula-prefix hardening remains unimplemented after an AI coding tool safety restriction.

## Local development

Install dependencies and start the development server.

```sh
npm install
npm run dev
```

Run tests and create a production build.

```sh
npm test
npm run build
```

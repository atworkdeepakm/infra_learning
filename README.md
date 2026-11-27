# InfraAtlas

An interactive infrastructure-learning workspace built with React, TypeScript, Tailwind CSS, and Vite.

## Features

- Data center topology and hardware drill-down views
- Infrastructure depth and storage protocol controls
- Windows Server troubleshooting workbench
- Report header exploration and data-trap checklists
- Reverse troubleshooting workflow
- Object-model reference view

## Requirements

- Node.js 18 or newer
- npm

## Getting started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Scripts

```bash
npm run dev      # Start the development server
npm run build    # Type-check and build the production bundle
npm run preview  # Preview the production build locally
```

## Project structure

```text
src/
├── components/       # React views and layout components
├── data/             # Data center, device, and object-model datasets
├── types/            # Shared TypeScript types
└── utils/            # Shared utilities
```

## Development

The app is a client-side Vite application. Source changes live under `src/`; Vite and TypeScript provide development and build tooling.

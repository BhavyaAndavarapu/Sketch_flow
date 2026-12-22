# SketchFlow — Visual Collaboration Studio

A real-time multiplayer whiteboard and visual workspace built with Next.js 14, Tailwind CSS, Radix UI, Convex, Clerk, and Liveblocks.

## Features

- Infinite panning whiteboard with toggleable dot grid and recenter control
- Bottom studio dock with Select (`V`), Text (`T`), Sticky Note (`N`), Rectangle (`R`), Ellipse (`O`), Freehand Pen (`P`), Undo (`Ctrl+Z`), and Redo (`Ctrl+Shift+Z`)
- Floating selection inspector with 10 studio color swatches, layer ordering, and delete shortcut
- Live collaborator presence, colored cursors, and one-click share links
- Workspace management with Clerk organizations, Grid/List views, search, and starred canvases
- Real-time persistence via Convex and Liveblocks

## Environment Setup

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
LIVEBLOCKS_SECRET_KEY=
CONVEX_DEPLOYMENT=
NEXT_PUBLIC_CONVEX_URL=
```

## Local Development

```shell
npm install
npx convex dev --typecheck=disable
npm run dev
```

Open `http://localhost:3000`.

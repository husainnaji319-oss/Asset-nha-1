# Bear Phone POS

## Overview

Bear Phone is a mobile-first Arabic Point of Sale (POS) application for a phone store. It's built as a React Native/Expo app with an Express backend. The app follows a "Midnight Gold" luxury tech boutique design theme with full RTL (right-to-left) Arabic support. Core functionality includes creating sales transactions, managing sale history, warranty tracking, and sending invoices/reviews via WhatsApp.

The app uses a hybrid architecture: the frontend is an Expo Router app (supporting iOS, Android, and web), while the backend is an Express server with PostgreSQL via Drizzle ORM. However, the primary data storage for sales currently uses AsyncStorage (local device storage), not the database.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo / React Native)

- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture
- **Routing**: Expo Router v6 with file-based routing (`app/` directory). Tab-based navigation with two tabs: Sales (`index.tsx`) and History (`history.tsx`)
- **Language/RTL**: Fully Arabic interface with forced RTL layout via `I18nManager.forceRTL(true)` in the root layout
- **Fonts**: Google Font "Cairo" (Regular, SemiBold, Bold) loaded via `@expo-google-fonts/cairo`
- **Design System**: "Midnight Gold" theme defined in `constants/colors.ts` — slate-900 backgrounds, slate-800 cards, amber-500 accents, white text
- **State Management**: React Query (`@tanstack/react-query`) for server state; React `useState` for local component state
- **Local Storage**: AsyncStorage (`@react-native-async-storage/async-storage`) stores sales data locally on-device via `lib/storage.ts`
- **WhatsApp Integration**: `lib/whatsapp.ts` generates formatted Arabic invoice/review/warranty messages and opens WhatsApp via `Linking.openURL` — never uses `window.open`
- **Error Handling**: Class-based ErrorBoundary component wraps the entire app
- **Keyboard Handling**: Uses `react-native-keyboard-controller` with `KeyboardAwareScrollViewCompat` for the main sale screen scroll area, and `KeyboardAvoidingView` (behavior="padding") wrapping modal content to keep inputs visible above the keyboard on iOS/Android. Modals dismiss keyboard on background tap.

### Backend (Express)

- **Framework**: Express 5 running on Node.js
- **Entry Point**: `server/index.ts` — sets up CORS (supports Replit domains and localhost), JSON parsing, and routes
- **Routes**: `server/routes.ts` — currently a skeleton with no custom API routes defined yet. All routes should be prefixed with `/api`
- **Storage Layer**: `server/storage.ts` — currently uses in-memory storage (`MemStorage` class) with a `Map`. Implements `IStorage` interface for easy swapping to database-backed storage
- **Development**: Uses `tsx` for TypeScript execution in dev; `esbuild` for production bundling

### Database

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Defined in `shared/schema.ts` — currently only has a `users` table with `id` (UUID), `username`, and `password`
- **Migrations**: Output to `./migrations` directory via `drizzle-kit`
- **Schema Push**: Use `npm run db:push` to push schema changes
- **Validation**: Uses `drizzle-zod` to generate Zod schemas from Drizzle table definitions
- **Note**: The sales data is NOT currently stored in the database — it's in AsyncStorage. The database schema may need to be extended to include sales, sale items, and warranty information if server-side persistence is needed

### Build & Deployment

- **Dev Mode**: Two processes — `npm run expo:dev` for the Expo dev server and `npm run server:dev` for the Express backend
- **Production Build**: `npm run expo:static:build` creates a static web export; `npm run server:build` bundles the server with esbuild; `npm run server:prod` runs the production server
- **Static Build Script**: `scripts/build.js` handles the Expo static export process, spawning Metro and bundling for web
- **Landing Page**: `server/templates/landing-page.html` serves as a fallback/loading page when the app bundle isn't available

### Key Design Decisions

1. **Local-first data storage**: Sales are stored in AsyncStorage rather than the server database, making the app work offline. This means data is device-specific and not synced across devices.
2. **WhatsApp as communication channel**: Instead of email or SMS, all customer communication (invoices, reviews, warranty info) goes through WhatsApp using deep links.
3. **Shared schema directory**: `shared/` contains code shared between frontend and backend (currently just database schema and types).
4. **Tab-based navigation**: Simple two-tab layout (Sales + History) keeps the UX focused for a POS workflow.

## External Dependencies

- **PostgreSQL**: Required via `DATABASE_URL` environment variable for Drizzle ORM. Currently only stores user data but is set up for expansion
- **AsyncStorage**: Local device storage for sales data (no cloud sync)
- **WhatsApp**: Customer communication via `whatsapp://` deep links — no API integration, just URL scheme
- **Google Fonts**: Cairo font family loaded at runtime via Expo
- **Expo Services**: Uses various Expo modules (haptics, crypto, image picker, location, etc.)
- **Replit Environment**: Relies on Replit environment variables (`REPLIT_DEV_DOMAIN`, `REPLIT_DOMAINS`, `REPLIT_INTERNAL_APP_DOMAIN`) for CORS and URL configuration
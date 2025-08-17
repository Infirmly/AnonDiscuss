# Overview

This is a full-stack forum/discussion board application built with React, Express, and PostgreSQL. The application allows users to create discussion threads, categorize them, and reply to threads in an anonymous fashion. It features a modern UI built with shadcn/ui components and Tailwind CSS, with a focus on providing a clean, Reddit-style discussion platform.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Client-side routing with Wouter for single-page application navigation
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Theme System**: Light/dark mode support with localStorage persistence

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **API Design**: RESTful API with JSON responses
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Development Server**: Vite middleware integration for seamless development experience
- **Error Handling**: Centralized error handling middleware with proper HTTP status codes

## Data Storage
- **Database**: PostgreSQL with Neon serverless hosting
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Tables**: 
  - `threads` - Discussion topics with metadata (title, content, category, view/reply counts)
  - `replies` - Responses to threads
  - `users` - User accounts with username/password authentication
- **Data Validation**: Zod schemas for runtime type checking and validation

## Authentication & Authorization
- **User System**: Username/password based authentication
- **Anonymous Usage**: Support for anonymous posting with generated user identifiers
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)

## External Dependencies

### Core Framework Dependencies
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight client-side routing
- **drizzle-orm & drizzle-kit**: Type-safe database operations and migrations
- **@neondatabase/serverless**: PostgreSQL serverless database connection

### UI & Styling Dependencies
- **@radix-ui/react-***: Accessible component primitives for complex UI elements
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe component variant handling
- **lucide-react**: Icon library

### Development & Build Tools
- **vite**: Fast build tool and development server
- **@vitejs/plugin-react**: React support for Vite
- **typescript**: Type safety and developer experience
- **tsx**: TypeScript execution for development server

### Database & Validation
- **zod**: Runtime type validation and schema definition
- **date-fns**: Date manipulation utilities
- **connect-pg-simple**: PostgreSQL session store for Express

### Replit Integration
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Replit-specific development tooling
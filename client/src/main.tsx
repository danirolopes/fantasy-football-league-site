import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { ConvexReactClient } from 'convex/react';
import './index.css';
import { DemoApp } from './DemoApp';
import { ThemeProvider } from '@/components/theme-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { AuthRouterProvider } from '@/components/auth-router-provider';
import { fantasyHofAuthStorage } from '@/lib/auth-cookie-storage';

const convexUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found.');
}

const root = createRoot(rootElement);

if (convexUrl) {
  const convex = new ConvexReactClient(convexUrl);
  const storage = fantasyHofAuthStorage();

  root.render(
    <StrictMode>
      <ConvexAuthProvider client={convex} {...(storage ? { storage } : {})}>
        <ThemeProvider defaultTheme="system" storageKey="app-theme">
          <TooltipProvider>
            <Toaster />
            <AuthRouterProvider />
          </TooltipProvider>
        </ThemeProvider>
      </ConvexAuthProvider>
    </StrictMode>
  );
} else {
  root.render(
    <StrictMode>
      <DemoApp />
    </StrictMode>
  );
}

import * as React from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { MobileTopBar } from './MobileTopBar';

const SIDEBAR_OPEN_KEY = 'crm.sidebar.open';

function readSidebarOpen(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_OPEN_KEY) !== 'false';
  } catch {
    return true;
  }
}

/**
 * Floating shell (Intercom structure, Hearth colours): from 768px the app is
 * a fixed-height canvas (`bg-sidebar`); the 200px sidebar sits directly on
 * it and each page renders its own floating panel(s) via `PageContainer`
 * with 8px of canvas around them. On desktop the sidebar collapses to a 64px icon rail
 * from the `SidebarToggle` in each page's title row (or Cmd/Ctrl+B); the
 * choice is remembered in localStorage. Below 768px a sticky top bar opens the sidebar
 * as a sheet. Pages own their padding (`PageContainer`).
 */
export function Layout() {
  const [open, setOpen] = React.useState(readSidebarOpen);

  const handleOpenChange = React.useCallback((next: boolean) => {
    setOpen(next);
    try {
      window.localStorage.setItem(SIDEBAR_OPEN_KEY, String(next));
    } catch {
      // Private mode / storage full: the choice just isn't remembered.
    }
  }, []);

  return (
    <SidebarProvider
      open={open}
      onOpenChange={handleOpenChange}
      className="md:h-svh md:overflow-hidden md:bg-sidebar"
    >
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col md:h-svh">
        <MobileTopBar />
        {/* min-w-0 lets wide content scroll inside its own container instead of
            stretching the whole main area past the viewport. From 768px the
            inset is transparent canvas and the page's panels scroll inside.
            The 8px left padding keeps each panel's ring clear of the fixed
            sidebar layer, which would otherwise cover its left edge. */}
        <SidebarInset className="min-h-0 min-w-0 md:h-svh md:min-h-0 md:bg-transparent md:p-2">
          <Outlet />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

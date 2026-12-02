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
 * Hearth shell: 200px sidebar (width set by `ui/sidebar`) and an Ivory canvas
 * with no desktop header. On desktop the sidebar collapses to a 64px icon rail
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
    <SidebarProvider open={open} onOpenChange={handleOpenChange}>
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        {/* min-w-0 lets wide content scroll inside its own container instead of
            stretching the whole main area past the viewport. */}
        <SidebarInset className="min-h-0 min-w-0">
          <Outlet />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

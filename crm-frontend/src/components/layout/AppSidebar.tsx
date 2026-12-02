import { useId } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Bell, LayoutDashboard, Package, Users } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { BrandMark } from '@/components/layout/BrandMark';
import { NavUser } from '@/components/layout/NavUser';
import { NotificationsBell } from '@/components/layout/NotificationsBell';
import { useUnreadCount } from '@/hooks/use-notifications';

const navMain = [
  { title: 'Painel', url: '/', icon: LayoutDashboard },
  { title: 'Clientes', url: '/customers', icon: Users },
  { title: 'Serviços', url: '/services', icon: Package },
  { title: 'Notificações', url: '/notifications', icon: Bell, hasBadge: true },
  { title: 'Eventos', url: '/events', icon: Activity },
];

const isActive = (pathname: string, url: string) =>
  url === '/' ? pathname === '/' : pathname === url || pathname.startsWith(`${url}/`);

/**
 * Hearth sidebar (DESIGN.md › Shell): brand row with the notifications bell,
 * "Área de trabalho" nav, user card at the bottom. On desktop it collapses
 * to a 64px icon rail (`SidebarToggle`, Cmd/Ctrl+B): labels, wordmark and the
 * user's name are visually hidden (kept for screen readers), each item shows
 * its name as a tooltip, and unread notifications become a dot on the icon.
 * On mobile the same content opens as a sheet from the top bar, which
 * carries its own bell.
 */
export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  const { data: unreadCount = 0 } = useUnreadCount();
  const navLabelId = useId();

  // In the mobile sheet, following a link should reveal the page.
  const closeSheet = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="flex-row items-center justify-between gap-2">
        <Link
          to="/"
          onClick={closeSheet}
          className="ml-3 flex min-h-9 items-center gap-2.5 rounded-sm text-foreground group-data-[collapsible=icon]:ml-0.5"
        >
          <BrandMark />
          <span className="type-heading group-data-[collapsible=icon]:sr-only">JVL</span>
        </Link>
        {!isMobile && (
          <NotificationsBell
            side="right"
            align="start"
            className="group-data-[collapsible=icon]:hidden"
          />
        )}
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <nav aria-labelledby={navLabelId}>
            <SidebarGroupLabel id={navLabelId}>Área de trabalho</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navMain.map((item) => {
                  const active = isActive(pathname, item.url);
                  const showBadge = item.hasBadge && unreadCount > 0;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                        <Link
                          to={item.url}
                          aria-current={active ? 'page' : undefined}
                          onClick={closeSheet}
                        >
                          <item.icon aria-hidden />
                          <span className="group-data-[collapsible=icon]:sr-only">
                            {item.title}
                          </span>
                          {showBadge && <span className="sr-only">, {unreadCount} por ler</span>}
                        </Link>
                      </SidebarMenuButton>
                      {showBadge && (
                        // Collapsed rail: the count pill is hidden, a dot on the icon remains.
                        <span
                          aria-hidden
                          className="pointer-events-none absolute top-1 left-4.5 hidden size-2 rounded-full bg-status-info ring-2 ring-sidebar group-data-[collapsible=icon]:block"
                        />
                      )}
                      {showBadge && (
                        <SidebarMenuBadge aria-hidden>
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </nav>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}

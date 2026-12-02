import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Desktop sidebar toggle, placed in the page content (before the page title or
 * breadcrumb) so it stays reachable when the sidebar is hidden. Below 768px
 * the mobile top bar has its own trigger, so this one is hidden.
 */
export function SidebarToggle({ className }: { className?: string }) {
  const { open, toggleSidebar } = useSidebar();
  const label = open ? 'Recolher menu' : 'Expandir menu';
  const Icon = open ? PanelLeftClose : PanelLeftOpen;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleSidebar}
          // No aria-expanded: the ghost button styles it as pressed, and the
          // label already says which way it acts.
          aria-label={label}
          className={cn('hidden shrink-0 text-muted-foreground md:inline-flex', className)}
        >
          <Icon aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex items-center gap-2">
        {label}
        <span className="flex gap-0.5">
          <Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>B</Kbd>
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

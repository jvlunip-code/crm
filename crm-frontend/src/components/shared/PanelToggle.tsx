import { PanelLeftClose, PanelLeftDashed, PanelRightClose, PanelRightDashed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { PanelSide, PanelState } from '@/components/shared/page-panels';
import { cn } from '@/lib/utils';

const ICONS = {
  // Dashed "show" icons so they don't read as the main sidebar toggle.
  start: { open: PanelLeftClose, closed: PanelLeftDashed },
  end: { open: PanelRightClose, closed: PanelRightDashed },
};

/**
 * Hide / show a page side panel (desktop only). Lives in the panel's own
 * header while it is open, and in the main header bar while it is hidden.
 */
export function PanelToggle({
  side,
  panel,
  className,
}: {
  side: PanelSide;
  panel: PanelState;
  className?: string;
}) {
  const Icon = panel.open ? ICONS[side].open : ICONS[side].closed;
  const label = `${panel.open ? 'Ocultar' : 'Mostrar'} ${panel.label}`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => panel.setOpen(!panel.open)}
          aria-label={label}
          className={cn('hidden shrink-0 text-muted-foreground md:inline-flex', className)}
        >
          <Icon aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

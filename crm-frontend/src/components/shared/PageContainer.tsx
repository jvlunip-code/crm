import * as React from 'react';

import { PanelToggle } from '@/components/shared/PanelToggle';
import {
  PagePanelsContext,
  usePersistentOpen,
  type PanelSide,
  type PanelState,
} from '@/components/shared/page-panels';
import { cn } from '@/lib/utils';

/** Floating side panel chrome (from 768px): r16, hairline ring + soft lift,
 *  own scroll with the quiet (hover-only) thumb. Below 768px: a plain block
 *  under a hairline. */
const SIDE_PANEL =
  'min-h-0 border-t border-border md:scrollbar-panel-quiet md:overflow-y-auto md:rounded-xl md:border-0 md:bg-background md:shadow-panel';

/**
 * The page's floating panel(s) (Intercom-structure shell on Hearth colours).
 *
 * The main panel (r16, hairline ring + soft lift, own thin scrollbar) holds
 * `header` (a `PageHeader` bar that sticks to its top) and `children` in a
 * padded, centred 1200px column whose sections sit 16px apart. Panels
 * sit on the canvas 8px apart.
 *
 * Optional side panels, each with a sticky title row and a hide button:
 * - `aside` on the left (240px), e.g. a record's identity + section nav;
 * - `asideEnd` on the right (300px), e.g. a record's details.
 * From 1280px they flank the main panel (left | main | right). From 768px
 * to 1279px the right panel stacks under the left one so the main panel
 * keeps its width. A hidden panel's "show" button sits in the `PageHeader`
 * bar (via `PagePanelsContext`); with `panelsKey` the choice is remembered.
 * Below 768px there is no panel chrome and nothing hides: content first,
 * then the side panels, and the document scrolls as before.
 */
export function PageContainer({
  header,
  aside,
  asideLabel = 'Painel',
  asideEnd,
  asideEndLabel = 'Detalhes',
  panelsKey,
  className,
  children,
  ...props
}: React.ComponentProps<'section'> & {
  header?: React.ReactNode;
  aside?: React.ReactNode;
  /** Left panel title and accessible name. */
  asideLabel?: string;
  asideEnd?: React.ReactNode;
  /** Right panel title and accessible name. */
  asideEndLabel?: string;
  /** localStorage prefix for the panels' open state (e.g. "crm.customer"). */
  panelsKey?: string;
}) {
  const [startOpen, setStartOpen] = usePersistentOpen(
    aside && panelsKey ? `${panelsKey}.start` : undefined,
  );
  const [endOpen, setEndOpen] = usePersistentOpen(
    asideEnd && panelsKey ? `${panelsKey}.end` : undefined,
  );

  const panels = React.useMemo(() => {
    const value: Partial<Record<PanelSide, PanelState>> = {};
    if (aside) value.start = { open: startOpen, setOpen: setStartOpen, label: asideLabel };
    if (asideEnd) value.end = { open: endOpen, setOpen: setEndOpen, label: asideEndLabel };
    return value;
  }, [aside, asideEnd, startOpen, endOpen, setStartOpen, setEndOpen, asideLabel, asideEndLabel]);

  // Desktop layout depends on which panels are showing.
  const showStart = Boolean(aside && startOpen);
  const showEnd = Boolean(asideEnd && endOpen);

  let grid = '';
  let mainPlace = 'flex-1';
  let startPlace = '';
  let endPlace = '';
  if (showStart && showEnd) {
    grid =
      'md:grid md:gap-2 md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_18.75rem] xl:grid-rows-[minmax(0,1fr)]';
    mainPlace = 'md:col-start-2 md:row-start-1 md:row-span-2 xl:row-span-1';
    startPlace = 'md:col-start-1 md:row-start-1';
    endPlace = 'md:col-start-1 md:row-start-2 xl:col-start-3 xl:row-start-1';
  } else if (showStart) {
    grid = 'md:grid md:gap-2 md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]';
    mainPlace = 'md:col-start-2 md:row-start-1';
    startPlace = 'md:col-start-1 md:row-start-1';
  } else if (showEnd) {
    grid =
      'md:grid md:gap-2 md:grid-cols-[minmax(0,1fr)_16rem] md:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_18.75rem]';
    mainPlace = 'md:col-start-1 md:row-start-1';
    endPlace = 'md:col-start-2 md:row-start-1';
  }

  const sidePanel = (side: PanelSide, content: React.ReactNode, place: string) => {
    const panel = panels[side]!;
    return (
      <aside aria-label={panel.label} className={cn(SIDE_PANEL, place, !panel.open && 'md:hidden')}>
        {/* Title row with the hide button (desktop only). */}
        <div className="sticky top-0 z-10 hidden h-12 items-center justify-between gap-2 bg-background pr-2 pl-4 md:flex">
          <p className="type-section text-muted-foreground">{panel.label}</p>
          <PanelToggle side={side} panel={panel} />
        </div>
        {content}
      </aside>
    );
  };

  return (
    <PagePanelsContext.Provider value={panels}>
      <div data-slot="page" className={cn('flex min-h-0 w-full flex-1 flex-col', grid)}>
        <section
          data-slot="page-panel"
          className={cn(
            'flex min-w-0 flex-col md:scrollbar-panel md:overflow-y-auto md:rounded-xl md:bg-background md:shadow-panel',
            mainPlace,
          )}
          {...props}
        >
          {header}
          <div className="w-full shrink-0 px-4 pt-5 pb-8 md:px-6 md:pt-6 md:pb-10">
            <div className={cn('mx-auto flex w-full max-w-300 min-w-0 flex-col gap-4', className)}>
              {children}
            </div>
          </div>
        </section>
        {aside && sidePanel('start', aside, startPlace)}
        {asideEnd && sidePanel('end', asideEnd, endPlace)}
      </div>
    </PagePanelsContext.Provider>
  );
}

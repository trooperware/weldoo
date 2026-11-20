"use client";
import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';

let cancelScheduledNavigation: (() => void) | undefined;
const routes = new Set(['/','/network','/events','/jobs','/academy','/marketplace','/messages']);

export function NavigationPending({ href }: { href: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    cancelScheduledNavigation?.();
    const element = marker.current;
    const anchor = element?.closest('a');
    if (!anchor || !element) return;
    let firstFrame = 0, secondFrame = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const clear = () => {
      cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); clearTimeout(timeout);
      delete element.dataset.navigationPending;
      const layer = document.getElementById('navigation-feedback');
      if (layer) layer.hidden = true;
      if (cancelScheduledNavigation === clear) cancelScheduledNavigation = undefined;
    };
    function start(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || pathname === href || !routes.has(href)) return;
      const layer = document.getElementById('navigation-feedback');
      if (!layer) return; // Preserve normal Link navigation outside AppShell.
      event.preventDefault();
      event.stopPropagation(); // This navigation is scheduled below, not by React Link’s delegated handler.
      cancelScheduledNavigation?.();
      cancelScheduledNavigation = clear;
      element!.dataset.navigationPending = '';
      for (const item of layer.children) {
        if (item instanceof HTMLElement) item.hidden = item.dataset.feedbackSection !== (href === '/' ? 'feed' : href.slice(1));
      }
      layer.hidden = false;
      // Paint the existing DOM before starting route work; no flushSync/hydration flush.
      firstFrame = requestAnimationFrame(() => { secondFrame = requestAnimationFrame(() => router.push(href)); });
      timeout = setTimeout(clear, 10000);
    }
    let intentTimer: ReturnType<typeof setTimeout> | undefined;
    const prefetch = () => { if (pathname !== href && routes.has(href)) router.prefetch(href); };
    const cancelIntent = () => clearTimeout(intentTimer);
    const pointerIntent = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      cancelIntent();
      intentTimer = setTimeout(prefetch, 120);
    };
    anchor.addEventListener('pointerenter', pointerIntent);
    anchor.addEventListener('pointerleave', cancelIntent);
    anchor.addEventListener('focus', prefetch);
    anchor.addEventListener('click', start);
    return () => { cancelIntent(); anchor.removeEventListener('pointerenter', pointerIntent); anchor.removeEventListener('pointerleave', cancelIntent); anchor.removeEventListener('focus', prefetch); anchor.removeEventListener('click', start); if (cancelScheduledNavigation === clear) clear(); };
  }, [href, pathname, router]);
  return <span ref={marker} aria-hidden="true"/>;
}

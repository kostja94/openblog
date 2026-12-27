// Call in a client effect only after consent. Return the disposer from that effect.
export function connectAnalytics(track: (event: string, data: { slug: string }) => void) {
  function onClick(event: Event) {
    const slug = (event as CustomEvent).detail?.slug;
    if (typeof slug === "string" && /^[a-z0-9-]+$/.test(slug)) track("blog_cta_click", { slug });
  }
  window.addEventListener("openblog:cta", onClick);
  return () => window.removeEventListener("openblog:cta", onClick);
}

/**
 * Runs `callback` once the element scrolls near the viewport.
 *
 * Map libraries are the heaviest thing the app loads, and both the cabinet map
 * and the location picker can sit below the fold or inside a closed <details>.
 * Waiting for visibility keeps that work out of the first paint and out of
 * Lighthouse's initial audit window.
 */
export function whenVisible(
  element: Element,
  callback: () => void,
  rootMargin = "200px",
): () => void {
  if (typeof IntersectionObserver === "undefined") {
    callback();
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;

      observer.disconnect();
      callback();
    },
    { rootMargin },
  );

  observer.observe(element);

  return () => observer.disconnect();
}

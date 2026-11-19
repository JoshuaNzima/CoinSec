/**
 * The shapes Ziggy's `route()` accepts as its second argument: a named-parameter
 * map, or a single positional id/slug. Mirrors `RouteParams` in
 * `types/ziggy.d.ts` - a narrower type here would reject the ordinary
 * `route('things.update', id)` call that the raw function accepts.
 */
export type RouteParams = Record<string, any> | number | string;

/**
 * Safely resolve a named route, returning '#' if the route doesn't exist.
 * Use this instead of try/catch blocks in every component.
 */
export function safeRoute(name: string, params?: RouteParams): string {
  try {
    return route(name, params) as string;
  } catch {
    return '#';
  }
}

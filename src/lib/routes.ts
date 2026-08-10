import type { RouteName } from '../store/AppStore'

// Pages that require a logged-in farmer. Used by both the app shell
// (to render the Login gate) and the store (to remember the pending
// destination) so the list can never drift apart.
export const AUTHED_ROUTES: RouteName[] = [
  'dashboard',
  'twin',
  'scan',
  'result',
  'copilot',
  'alerts',
  'history',
  'weather',
  'irrigation',
  'forecast',
  'nutrients',
  'yield',
  'care',
  'schemes',
  'market',
  'calendar',
  'expenses',
  'sales',
  'checklist',
  'calculator',
]

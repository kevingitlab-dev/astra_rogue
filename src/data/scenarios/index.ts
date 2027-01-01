import type { EventCard } from '../../types/game';
import { TAIPEI_2027_EVENTS } from './taipei2027';
import { MING_MERCHANT_EVENTS } from './mingMerchant';
import { CYBER_2099_EVENTS } from './cyber2099';
import { DELAYED_OUTCOME_EVENTS } from './delayedEvents';

export { TAIPEI_2027_EVENTS, MING_MERCHANT_EVENTS, CYBER_2099_EVENTS, DELAYED_OUTCOME_EVENTS };

export const ALL_EVENTS: EventCard[] = [
  ...TAIPEI_2027_EVENTS,
  ...MING_MERCHANT_EVENTS,
  ...CYBER_2099_EVENTS,
  ...DELAYED_OUTCOME_EVENTS
];

export const EVENT_MAP: ReadonlyMap<string, EventCard> = new Map(ALL_EVENTS.map(e => [e.id, e]));

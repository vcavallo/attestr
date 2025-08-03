import { useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import { NostrEvent } from '@nostrify/nostrify';

export interface UserRelay {
  url: string;
  read: boolean;
  write: boolean;
}

/**
 * Hook to fetch user relay list from NIP-65 (kind 10002)
 */
export function useUserRelays(pubkey?: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['user-relays', pubkey],
    queryFn: async (c) => {
      if (!pubkey) return [];

      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);
      
      // Query for the user's relay list metadata (kind 10002)
      const events = await nostr.query([{
        kinds: [10002],
        authors: [pubkey],
        limit: 1,
      }], { signal });

      if (events.length === 0) return [];

      const relayEvent = events[0];
      return parseRelayList(relayEvent);
    },
    enabled: !!pubkey,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}

/**
 * Parse a NIP-65 relay list event into UserRelay objects
 */
function parseRelayList(event: NostrEvent): UserRelay[] {
  const relays: UserRelay[] = [];

  for (const tag of event.tags) {
    if (tag[0] === 'r' && tag[1]) {
      const url = tag[1];
      const marker = tag[2];

      let read = true;
      let write = true;

      // If marker is specified, set read/write accordingly
      if (marker === 'read') {
        write = false;
      } else if (marker === 'write') {
        read = false;
      }

      relays.push({ url, read, write });
    }
  }

  return relays;
}

/**
 * Get all relay URLs from a user's relay list
 */
export function getAllRelayUrls(userRelays: UserRelay[]): string[] {
  return userRelays.map(relay => relay.url);
}

/**
 * Get read relay URLs from a user's relay list
 */
export function getReadRelayUrls(userRelays: UserRelay[]): string[] {
  return userRelays.filter(relay => relay.read).map(relay => relay.url);
}

/**
 * Get write relay URLs from a user's relay list
 */
export function getWriteRelayUrls(userRelays: UserRelay[]): string[] {
  return userRelays.filter(relay => relay.write).map(relay => relay.url);
}
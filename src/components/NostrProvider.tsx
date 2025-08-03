import React, { useEffect, useRef } from 'react';
import { NostrEvent, NPool, NRelay1 } from '@nostrify/nostrify';
import { NostrContext } from '@nostrify/react';
import { useQueryClient } from '@tanstack/react-query';
import { useAppContext } from '@/hooks/useAppContext';

interface NostrProviderProps {
  children: React.ReactNode;
}

const NostrProvider: React.FC<NostrProviderProps> = (props) => {
  const { children } = props;
  const { config, presetRelays } = useAppContext();

  const queryClient = useQueryClient();

  // Create NPool instance only once
  const pool = useRef<NPool | undefined>(undefined);

  // Use refs so the pool always has the latest data
  const configRef = useRef(config);

  // Update refs when config changes
  useEffect(() => {
    configRef.current = config;
    queryClient.resetQueries();
  }, [config, queryClient]);

  // Initialize NPool only once
  if (!pool.current) {
    pool.current = new NPool({
      open(url: string) {
        return new NRelay1(url);
      },
      reqRouter(filters) {
        const currentConfig = configRef.current;

        // Get effective relay URLs for reading
        let readRelays: string[];
        if (currentConfig.relayUrls && currentConfig.relayUrls.length > 0) {
          readRelays = currentConfig.relayUrls;
        } else {
          readRelays = [currentConfig.relayUrl];
        }

        const relayMap = new Map<string, typeof filters>();

        // Distribute the query to all read relays
        readRelays.forEach(url => {
          relayMap.set(url, filters);
        });

        return relayMap;
      },
      eventRouter(_event: NostrEvent) {
        const currentConfig = configRef.current;

        // For writing, use configured relays + preset relays for better distribution
        const writeRelays = new Set<string>();

        // Add configured relays
        if (currentConfig.relayUrls && currentConfig.relayUrls.length > 0) {
          currentConfig.relayUrls.forEach(url => writeRelays.add(url));
        } else {
          writeRelays.add(currentConfig.relayUrl);
        }

        // Add preset relays (up to 5 total)
        for (const { url } of (presetRelays ?? [])) {
          writeRelays.add(url);
          if (writeRelays.size >= 5) break;
        }

        return Array.from(writeRelays);
      },
    });
  }

  return (
    <NostrContext.Provider value={{ nostr: pool.current }}>
      {children}
    </NostrContext.Provider>
  );
};

export default NostrProvider;
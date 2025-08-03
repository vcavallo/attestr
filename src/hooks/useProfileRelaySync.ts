import { useEffect } from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useUserRelays, getAllRelayUrls } from '@/hooks/useUserRelays';
import { useAppContext } from '@/hooks/useAppContext';

/**
 * Hook that syncs user profile relays with app configuration
 * when useProfileRelays is enabled
 */
export function useProfileRelaySync() {
  const { config, updateConfig } = useAppContext();
  const { user } = useCurrentUser();
  const { data: userRelays = [] } = useUserRelays(user?.pubkey);

  useEffect(() => {
    // Only sync if profile relays are enabled and we have user relays
    if (config.useProfileRelays && userRelays.length > 0) {
      const relayUrls = getAllRelayUrls(userRelays);
      
      // Update the configuration with the user's relay list
      updateConfig((current) => ({
        ...current,
        relayUrls,
        // Keep the first relay as the primary for backward compatibility
        relayUrl: relayUrls[0] || current.relayUrl,
      }));
    }
  }, [config.useProfileRelays, userRelays, updateConfig]);
}
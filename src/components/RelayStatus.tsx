import { useAppContext } from '@/hooks/useAppContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wifi, Users } from 'lucide-react';

export function RelayStatus() {
  const { config } = useAppContext();

  const getEffectiveRelays = () => {
    if (config.relayUrls && config.relayUrls.length > 0) {
      return config.relayUrls;
    }

    return [config.relayUrl];
  };

  const effectiveRelays = getEffectiveRelays();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wifi className="h-5 w-5" />
          Relay Configuration
        </CardTitle>
        <CardDescription>
          Current relay setup for reading and writing events
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            Manual Selection
          </Badge>
        </div>

        <div>
          <h4 className="font-medium mb-2 flex items-center gap-2">
            <Users className="h-4 w-4" />
            Active Relays ({effectiveRelays.length})
          </h4>
          <div className="space-y-1">
            {effectiveRelays.map((relay, index) => (
              <div key={relay} className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <code className="text-xs bg-muted px-2 py-1 rounded">
                  {relay.replace(/^wss?:\/\//, '')}
                </code>
                {index === 0 && (
                  <Badge variant="outline" className="text-xs">
                    Primary
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          <p>
            Using manually selected relays. Events will be published to these relays plus preset public relays for better distribution.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
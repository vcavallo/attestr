import { nip19 } from 'nostr-tools';
import { useParams } from 'react-router-dom';
import NotFound from './NotFound';

export function NIP19Page() {
  const { nip19: identifier } = useParams<{ nip19: string }>();

  if (!identifier) {
    return <NotFound />;
  }

  let decoded;
  try {
    decoded = nip19.decode(identifier);
  } catch {
    return <NotFound />;
  }

  const { type } = decoded;

  const renderContent = () => {
    switch (type) {
      case 'npub':
      case 'nprofile':
        // AI agent should implement profile view here
        return <div className="text-center">Profile placeholder</div>;

      case 'note':
        // AI agent should implement note view here
        return <div className="text-center">Note placeholder</div>;

      case 'nevent':
        // AI agent should implement event view here
        return <div className="text-center">Event placeholder</div>;

      case 'naddr':
        // AI agent should implement addressable event view here
        return <div className="text-center">Addressable event placeholder</div>;

      default:
        return <NotFound />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 pb-safe-area-inset-bottom">
        {renderContent()}
      </div>
    </div>
  );
}
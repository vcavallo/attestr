import { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import {
  FileText,
  Users,
  CheckCircle,
  AlertTriangle,
  Clock,
  Eye,
  Calendar,
  Hash,
  Edit
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ContractData, ContractStatus } from '@/lib/attestr';
import { useAuthor } from '@/hooks/useAuthor';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { genUserName } from '@/lib/genUserName';
import { ContractDetailDialog } from './ContractDetailDialog';
import { EditDraftDialog } from './EditDraftDialog';

const statusConfig: Record<ContractStatus, {
  label: string;
  color: 'default' | 'secondary' | 'destructive' | 'outline';
  icon: React.ComponentType<{ className?: string }>;
}> = {
  draft: { label: 'Draft', color: 'outline', icon: FileText },
  pending_commitment: { label: 'Pending', color: 'secondary', icon: Clock },
  mutually_agreed: { label: 'Agreed', color: 'default', icon: Users },
  honored: { label: 'Honored', color: 'default', icon: CheckCircle },
  disputed: { label: 'Disputed', color: 'destructive', icon: AlertTriangle },
  incomplete: { label: 'Incomplete', color: 'outline', icon: FileText },
};

interface ContractCardProps {
  contract: ContractData;
}

function PartyAvatar({ pubkey }: { pubkey: string }) {
  const author = useAuthor(pubkey);
  const metadata = author.data?.metadata;
  const displayName = metadata?.name ?? genUserName(pubkey);
  const profileImage = metadata?.picture;

  return (
    <div className="flex items-center space-x-2">
      <Avatar className="h-6 w-6">
        <AvatarImage src={profileImage} alt={displayName} />
        <AvatarFallback className="text-xs">
          {displayName.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="text-sm text-muted-foreground truncate max-w-24">
        {displayName}
      </span>
    </div>
  );
}

export function ContractCard({ contract }: ContractCardProps) {
  const { user } = useCurrentUser();
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editDraftDialogOpen, setEditDraftDialogOpen] = useState(false);
  const config = statusConfig[contract.status];
  const Icon = config.icon;

  const isParty = user && contract.parties.includes(user.pubkey);
  const hasUserCommitted = user && contract.commitments.some(c => c.pubkey === user.pubkey);
  const canEditDraft = isParty && !hasUserCommitted;

  const truncatedText = contract.text.length > 150
    ? contract.text.slice(0, 150) + '...'
    : contract.text;

  return (
    <>
      <Link to={`/contract/${contract.uuid}`} className="block">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <CardTitle className="text-lg truncate">
                  Contract {contract.uuid.split('-')[1]?.slice(0, 8)}
                </CardTitle>
                <Badge variant={config.color} className="shrink-0">
                  <Icon className="h-3 w-3 mr-1" />
                  {config.label}
                </Badge>
              </div>
              <CardDescription className="flex items-center space-x-4 text-xs">
                <span className="flex items-center space-x-1">
                  <Calendar className="h-3 w-3" />
                  <span>{format(new Date(contract.createdAt * 1000), 'MMM d, yyyy')}</span>
                </span>
                {contract.agreementHash && (
                  <span className="flex items-center space-x-1">
                    <Hash className="h-3 w-3" />
                    <span className="font-mono">{contract.agreementHash.slice(0, 8)}...</span>
                  </span>
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          <div className="space-y-4">
            {/* Contract Text Preview */}
            <div className="text-sm text-muted-foreground">
              {truncatedText || 'No contract text available'}
            </div>

            {/* Parties */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Parties:</span>
              </div>
              <div className="flex items-center space-x-2">
                {contract.parties.slice(0, 2).map((pubkey) => (
                  <PartyAvatar key={pubkey} pubkey={pubkey} />
                ))}
                {contract.parties.length > 2 && (
                  <span className="text-xs text-muted-foreground">
                    +{contract.parties.length - 2} more
                  </span>
                )}
              </div>
            </div>

            {/* Expiration */}
            {contract.expirationDate && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Expires:</span>
                <span className="font-medium">
                  {format(new Date(contract.expirationDate), 'MMM d, yyyy')}
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-2">
              {canEditDraft && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setEditDraftDialogOpen(true);
                  }}
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              )}
              <Link to={`/contract/${contract.uuid}`}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
        </Card>
      </Link>

      <ContractDetailDialog
        contract={contract}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
      />

      <EditDraftDialog
        contract={contract}
        open={editDraftDialogOpen}
        onOpenChange={setEditDraftDialogOpen}
      />
    </>
  );
}
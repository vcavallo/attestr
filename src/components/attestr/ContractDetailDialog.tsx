import { useState } from 'react';
import { format } from 'date-fns';
import {
  FileText,
  Users,
  CheckCircle,
  AlertTriangle,
  Clock,
  Hash,
  Calendar,
  Copy,
  Signature,
  ThumbsUp,
  ThumbsDown,
  Edit
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ContractData, ContractStatus, verifyMutualAgreement, getLatestDraftsByParty, getTagValue } from '@/lib/attestr';
import { useAuthor } from '@/hooks/useAuthor';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { genUserName } from '@/lib/genUserName';
import { useToast } from '@/hooks/useToast';

import { CommitContractDialog } from './CommitContractDialog';
import { OutcomeDialog } from './OutcomeDialog';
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

interface ContractDetailDialogProps {
  contract: ContractData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function PartyDetails({ pubkey, role }: { pubkey: string; role?: string }) {
  const author = useAuthor(pubkey);
  const metadata = author.data?.metadata;
  const displayName = metadata?.name ?? genUserName(pubkey);
  const profileImage = metadata?.picture;

  return (
    <div className="flex items-center space-x-3">
      <Avatar className="h-8 w-8">
        <AvatarImage src={profileImage} alt={displayName} />
        <AvatarFallback className="text-xs">
          {displayName.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{displayName}</p>
        <p className="text-xs text-muted-foreground font-mono truncate">
          {pubkey.slice(0, 16)}...
        </p>
      </div>
      {role && (
        <Badge variant="outline" className="text-xs">
          {role}
        </Badge>
      )}
    </div>
  );
}

export function ContractDetailDialog({ contract, open, onOpenChange }: ContractDetailDialogProps) {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [commitDialogOpen, setCommitDialogOpen] = useState(false);
  const [outcomeDialogOpen, setOutcomeDialogOpen] = useState(false);
  const [editDraftDialogOpen, setEditDraftDialogOpen] = useState(false);

  const config = statusConfig[contract.status];
  const Icon = config.icon;

  const isParty = user && contract.parties.includes(user.pubkey);
  const agreementResult = verifyMutualAgreement(contract.commitments, contract.uuid);
  const hasUserCommitted = user && contract.commitments.some(c => c.pubkey === user.pubkey);
  const hasUserOutcome = user && contract.outcomes.some(o => o.pubkey === user.pubkey);

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: 'Copied to clipboard',
        description: `${label} has been copied to your clipboard.`,
      });
    } catch {
      toast({
        title: 'Failed to copy',
        description: 'Could not copy to clipboard.',
        variant: 'destructive',
      });
    }
  };

  const canCommit = isParty && !hasUserCommitted && contract.text;
  const canOutcome = isParty && !hasUserOutcome && agreementResult.status === 'mutually_agreed';
  const canEditDraft = isParty && !hasUserCommitted; // Can edit draft until committed
  const latestDraftsByParty = getLatestDraftsByParty(contract.drafts);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="flex items-center space-x-2">
                  <span>Contract {contract.uuid.split('-')[1]?.slice(0, 8)}</span>
                  <Badge variant={config.color}>
                    <Icon className="h-3 w-3 mr-1" />
                    {config.label}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="flex items-center space-x-4 mt-1">
                  <span className="flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>{format(new Date(contract.createdAt * 1000), 'MMM d, yyyy HH:mm')}</span>
                  </span>
                  {contract.agreementHash && (
                    <span className="flex items-center space-x-1">
                      <Hash className="h-3 w-3" />
                      <span className="font-mono text-xs">{contract.agreementHash.slice(0, 16)}...</span>
                    </span>
                  )}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh]">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="drafts">Drafts ({contract.drafts.length})</TabsTrigger>
                <TabsTrigger value="commitments">Commitments ({contract.commitments.length})</TabsTrigger>
                <TabsTrigger value="outcomes">Outcomes ({contract.outcomes.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6 mt-6">
                {/* Contract Text */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Contract Terms</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-md">
                      {contract.text || 'No contract text available'}
                    </div>
                    {contract.text && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => copyToClipboard(contract.text, 'Contract text')}
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy Text
                      </Button>
                    )}
                  </CardContent>
                </Card>

                {/* Parties */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Parties</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {contract.parties.map((pubkey, index) => (
                      <PartyDetails
                        key={pubkey}
                        pubkey={pubkey}
                        role={user?.pubkey === pubkey ? 'You' : `Party ${index + 1}`}
                      />
                    ))}
                  </CardContent>
                </Card>

                {/* Contract Details */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">UUID:</span>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-sm">{contract.uuid}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(contract.uuid, 'Contract UUID')}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    {contract.agreementHash && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Agreement Hash:</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-sm">{contract.agreementHash.slice(0, 16)}...</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(contract.agreementHash!, 'Agreement hash')}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {contract.expirationDate && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Expiration:</span>
                        <span className="text-sm font-medium">
                          {format(new Date(contract.expirationDate), 'MMM d, yyyy')}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Actions */}
                {isParty && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {canEditDraft && (
                        <Button
                          onClick={() => setEditDraftDialogOpen(true)}
                          variant="outline"
                          className="w-full"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit Draft
                        </Button>
                      )}

                      {canCommit && (
                        <Button
                          onClick={() => setCommitDialogOpen(true)}
                          className="w-full"
                        >
                          <Signature className="h-4 w-4 mr-2" />
                          Sign Contract
                        </Button>
                      )}

                      {canOutcome && (
                        <Button
                          onClick={() => setOutcomeDialogOpen(true)}
                          variant="outline"
                          className="w-full"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Report Outcome
                        </Button>
                      )}

                      {hasUserCommitted && !canOutcome && (
                        <div className="text-center text-sm text-muted-foreground py-4">
                          {agreementResult.status === 'mutually_agreed'
                            ? 'Waiting for contract fulfillment to report outcome'
                            : 'Waiting for counterparty to sign'
                          }
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="drafts" className="space-y-4 mt-6">
                {contract.drafts.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No drafts available
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Explanation */}
                    <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                      <p className="text-sm text-blue-800 dark:text-blue-200">
                        <strong>Current Drafts:</strong> Only the latest draft from each party is shown.
                        When a party updates their draft, it replaces their previous version (replaceable events).
                      </p>
                    </div>

                    {/* Show current drafts from each party */}
                    <div className="space-y-3">
                      {Object.values(latestDraftsByParty).map((draft) => {
                        const draftExpiration = getTagValue(draft, 'attestr-conclusion-date');
                        const draftExpirationDate = draftExpiration ? new Date(parseInt(draftExpiration) * 1000) : null;

                        return (
                          <Card key={`current-${draft.id}`}>
                            <CardHeader>
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <CardTitle className="text-sm flex items-center space-x-2">
                                    <span>Current draft from</span>
                                    <PartyDetails pubkey={draft.pubkey} />
                                  </CardTitle>
                                  <CardDescription className="space-y-1">
                                    <div>{format(new Date(draft.created_at * 1000), 'MMM d, yyyy HH:mm')}</div>
                                    {draftExpirationDate && (
                                      <div className="text-xs">
                                        Due: {format(draftExpirationDate, 'MMM d, yyyy')}
                                      </div>
                                    )}
                                  </CardDescription>
                                </div>
                                <Badge variant="default" className="text-xs">
                                  Current
                                </Badge>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="whitespace-pre-wrap text-sm bg-muted p-3 rounded">
                                {draft.content}
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="commitments" className="space-y-4 mt-6">
                {contract.commitments.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No commitments yet
                  </div>
                ) : (
                  contract.commitments
                    .sort((a, b) => b.created_at - a.created_at)
                    .map((commitment) => (
                      <Card key={commitment.id}>
                        <CardHeader>
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-sm">
                                Commitment by <PartyDetails pubkey={commitment.pubkey} />
                              </CardTitle>
                              <CardDescription>
                                {format(new Date(commitment.created_at * 1000), 'MMM d, yyyy HH:mm')}
                              </CardDescription>
                            </div>
                            <Badge variant="outline">
                              <Signature className="h-3 w-3 mr-1" />
                              Signed
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="text-sm font-mono bg-muted p-3 rounded">
                            {commitment.content}
                          </div>
                        </CardContent>
                      </Card>
                    ))
                )}
              </TabsContent>

              <TabsContent value="outcomes" className="space-y-4 mt-6">
                {contract.outcomes.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    No outcomes reported yet
                  </div>
                ) : (
                  contract.outcomes
                    .sort((a, b) => b.created_at - a.created_at)
                    .map((outcome) => (
                      <Card key={outcome.id}>
                        <CardHeader>
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-sm">
                                Outcome by <PartyDetails pubkey={outcome.pubkey} />
                              </CardTitle>
                              <CardDescription>
                                {format(new Date(outcome.created_at * 1000), 'MMM d, yyyy HH:mm')}
                              </CardDescription>
                            </div>
                            <Badge
                              variant={outcome.content === 'honored' ? 'default' : 'destructive'}
                            >
                              {outcome.content === 'honored' ? (
                                <ThumbsUp className="h-3 w-3 mr-1" />
                              ) : (
                                <ThumbsDown className="h-3 w-3 mr-1" />
                              )}
                              {outcome.content === 'honored' ? 'Honored' : 'Disputed'}
                            </Badge>
                          </div>
                        </CardHeader>
                      </Card>
                    ))
                )}
              </TabsContent>
            </Tabs>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <CommitContractDialog
        contract={contract}
        open={commitDialogOpen}
        onOpenChange={setCommitDialogOpen}
      />

      <OutcomeDialog
        contract={contract}
        open={outcomeDialogOpen}
        onOpenChange={setOutcomeDialogOpen}
      />

      <EditDraftDialog
        contract={contract}
        open={editDraftDialogOpen}
        onOpenChange={setEditDraftDialogOpen}
      />
    </>
  );
}
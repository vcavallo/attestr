import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, Users, CheckCircle, AlertTriangle, Clock, Search, Filter, SortAsc, SortDesc, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { LoginArea } from '@/components/auth/LoginArea';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAttestrContracts } from '@/hooks/useAttestrContracts';
import { ContractStatus } from '@/lib/attestr';
import { CreateContractDialog } from './CreateContractDialog';
import { ContractCard } from './ContractCard';
import { RelaySelector } from '@/components/RelaySelector';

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

type SortOption = 'created-desc' | 'created-asc' | 'due-desc' | 'due-asc';
type OutcomeFilter = 'all' | 'honored' | 'disputed';
type DueDateFilter = 'all' | 'overdue' | 'due-soon' | 'due-this-week' | 'due-this-month';

export function AttestrApp() {
  const { user } = useCurrentUser();
  const { data: contracts, isLoading, error } = useAttestrContracts();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchPubkey, setSearchPubkey] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('created-desc');
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>('all');
  const [dueDateFilter, setDueDateFilter] = useState<DueDateFilter>('all');

  const filteredAndSortedContracts = useMemo(() => {
    if (!contracts) return [];

    let filtered = contracts;

    // Tab filtering
    switch (activeTab) {
      case 'my-contracts':
        filtered = filtered.filter(contract =>
          user && contract.parties.includes(user.pubkey)
        );
        break;
      case 'drafts':
        filtered = filtered.filter(contract => contract.status === 'draft');
        break;
      case 'active':
        filtered = filtered.filter(contract =>
          ['pending_commitment', 'mutually_agreed'].includes(contract.status)
        );
        break;
      case 'completed':
        filtered = filtered.filter(contract =>
          ['honored', 'disputed'].includes(contract.status)
        );
        break;
    }

    // Pubkey search filtering
    if (searchPubkey.trim()) {
      const searchTerm = searchPubkey.trim().toLowerCase();
      filtered = filtered.filter(contract =>
        contract.parties.some(pubkey =>
          pubkey.toLowerCase().includes(searchTerm) ||
          (pubkey.startsWith('npub1') && pubkey.toLowerCase().includes(searchTerm))
        )
      );
    }

    // Outcome filtering
    if (outcomeFilter !== 'all') {
      filtered = filtered.filter(contract => contract.status === outcomeFilter);
    }

    // Due date filtering
    if (dueDateFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());

      filtered = filtered.filter(contract => {
        if (!contract.expirationDate) return false;
        const dueDate = new Date(contract.expirationDate);

        switch (dueDateFilter) {
          case 'overdue':
            return dueDate < today;
          case 'due-soon':
            return dueDate >= today && dueDate <= tomorrow;
          case 'due-this-week':
            return dueDate >= today && dueDate <= nextWeek;
          case 'due-this-month':
            return dueDate >= today && dueDate <= nextMonth;
          default:
            return true;
        }
      });
    }

    // Sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'created-asc':
          return a.createdAt - b.createdAt;
        case 'created-desc':
          return b.createdAt - a.createdAt;
        case 'due-asc':
          if (!a.expirationDate && !b.expirationDate) return 0;
          if (!a.expirationDate) return 1;
          if (!b.expirationDate) return -1;
          return new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime();
        case 'due-desc':
          if (!a.expirationDate && !b.expirationDate) return 0;
          if (!a.expirationDate) return 1;
          if (!b.expirationDate) return -1;
          return new Date(b.expirationDate).getTime() - new Date(a.expirationDate).getTime();
        default:
          return b.createdAt - a.createdAt;
      }
    });

    return filtered;
  }, [contracts, activeTab, user, searchPubkey, outcomeFilter, dueDateFilter, sortBy]);

  const renderContractsList = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <Card className="border-dashed">
          <CardContent className="py-12 px-8 text-center">
            <div className="max-w-sm mx-auto space-y-6">
              <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto" />
              <div>
                <h3 className="text-lg font-semibold mb-2">Failed to load contracts</h3>
                <p className="text-muted-foreground mb-4">
                  There was an error loading contracts. Try switching to a different relay.
                </p>
                <RelaySelector className="w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    if (filteredAndSortedContracts.length === 0) {
      const emptyMessages = {
        all: 'No contracts found',
        'my-contracts': 'You have no contracts yet',
        drafts: 'No draft contracts',
        active: 'No active contracts',
        completed: 'No completed contracts',
      };

      return (
        <Card className="border-dashed">
          <CardContent className="py-12 px-8 text-center">
            <div className="max-w-sm mx-auto space-y-6">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto" />
              <div>
                <h3 className="text-lg font-semibold mb-2">
                  {emptyMessages[activeTab as keyof typeof emptyMessages]}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {activeTab === 'all'
                    ? 'Try switching to a different relay to discover contracts.'
                    : 'Create your first contract to get started.'
                  }
                </p>
                {activeTab === 'all' ? (
                  <RelaySelector className="w-full" />
                ) : user ? (
                  <Button onClick={() => setCreateDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Contract
                  </Button>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-4">
        {filteredAndSortedContracts.map((contract) => (
          <ContractCard key={contract.uuid} contract={contract} />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 pb-safe-area-inset-bottom">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
          <div className="mb-6 lg:mb-0">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Attestr
            </h1>
            <p className="text-lg text-muted-foreground">
              Mutual agreement protocol on Nostr
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <Link to="/about">
                <Button variant="ghost" size="sm">
                  <Info className="h-4 w-4 mr-2" />
                  About
                </Button>
              </Link>
              <RelaySelector className="max-w-60" />
              <LoginArea className="max-w-60" />
            </div>
            {user && (
              <Button onClick={() => setCreateDialogOpen(true)} size="lg">
                <Plus className="h-4 w-4 mr-2" />
                New Contract
              </Button>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        {contracts && contracts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {Object.entries(
              contracts.reduce((acc, contract) => {
                acc[contract.status] = (acc[contract.status] || 0) + 1;
                return acc;
              }, {} as Record<ContractStatus, number>)
            ).map(([status, count]) => {
              const config = statusConfig[status as ContractStatus];
              const Icon = config.icon;
              return (
                <Card key={status}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {config.label}
                        </p>
                        <p className="text-2xl font-bold">{count}</p>
                      </div>
                      <Icon className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Main Content */}
        <Card>
          <CardHeader>
            <CardTitle>Contracts</CardTitle>
            <CardDescription>
              View and manage your mutual agreements on Nostr
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Filters and Search */}
            <div className="mb-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="search-pubkey">Search by Public Key</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="search-pubkey"
                      placeholder="Enter pubkey or npub..."
                      value={searchPubkey}
                      onChange={(e) => setSearchPubkey(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sort-by">Sort By</Label>
                  <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
                    <SelectTrigger id="sort-by">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="created-desc">
                        <div className="flex items-center space-x-2">
                          <SortDesc className="h-4 w-4" />
                          <span>Newest First</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="created-asc">
                        <div className="flex items-center space-x-2">
                          <SortAsc className="h-4 w-4" />
                          <span>Oldest First</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="due-desc">
                        <div className="flex items-center space-x-2">
                          <SortDesc className="h-4 w-4" />
                          <span>Due Date (Latest)</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="due-asc">
                        <div className="flex items-center space-x-2">
                          <SortAsc className="h-4 w-4" />
                          <span>Due Date (Earliest)</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="outcome-filter">Outcome Filter</Label>
                  <Select value={outcomeFilter} onValueChange={(value: OutcomeFilter) => setOutcomeFilter(value)}>
                    <SelectTrigger id="outcome-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Outcomes</SelectItem>
                      <SelectItem value="honored">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span>Honored Only</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="disputed">
                        <div className="flex items-center space-x-2">
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                          <span>Disputed Only</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="due-date-filter">Due Date Filter</Label>
                  <Select value={dueDateFilter} onValueChange={(value: DueDateFilter) => setDueDateFilter(value)}>
                    <SelectTrigger id="due-date-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Dates</SelectItem>
                      <SelectItem value="overdue">
                        <div className="flex items-center space-x-2">
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                          <span>Overdue</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="due-soon">
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span>Due Tomorrow</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="due-this-week">Due This Week</SelectItem>
                      <SelectItem value="due-this-month">Due This Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Quick Actions</Label>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchPubkey('');
                        setSortBy('created-desc');
                        setOutcomeFilter('all');
                        setDueDateFilter('all');
                      }}
                    >
                      <Filter className="h-4 w-4 mr-2" />
                      Clear Filters
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="my-contracts">Mine</TabsTrigger>
                <TabsTrigger value="drafts">Drafts</TabsTrigger>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="mt-6">
                {renderContractsList()}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>
            Vibed with{' '}
            <a
              href="https://soapbox.pub/mkstack"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              MKStack
            </a>
          </p>
        </div>
      </div>

      {/* Create Contract Dialog */}
      <CreateContractDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />
    </div>
  );
}
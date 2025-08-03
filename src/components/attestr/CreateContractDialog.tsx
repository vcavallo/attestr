import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useToast } from '@/hooks/useToast';
import { useCreateDraft } from '@/hooks/useAttestrPublish';
import { cn } from '@/lib/utils';
import { nip19 } from 'nostr-tools';

const createContractSchema = z.object({
  contractText: z.string().min(10, 'Contract text must be at least 10 characters'),
  counterpartyPubkey: z.string().min(1, 'Public key is required').refine((value) => {
    // Allow hex pubkeys (64 chars) or npub format
    if (value.length === 64 && /^[a-fA-F0-9]{64}$/.test(value)) {
      return true;
    }
    if (value.startsWith('npub1')) {
      try {
        const decoded = nip19.decode(value);
        return decoded.type === 'npub';
      } catch {
        return false;
      }
    }
    return false;
  }, 'Must be a valid hex public key (64 characters) or npub format'),
  expirationDate: z.date().optional(),
});

type CreateContractForm = z.infer<typeof createContractSchema>;

interface CreateContractDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateContractDialog({ open, onOpenChange }: CreateContractDialogProps) {
  const { toast } = useToast();
  const { mutateAsync: createDraft, isPending } = useCreateDraft();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const form = useForm<CreateContractForm>({
    resolver: zodResolver(createContractSchema),
    defaultValues: {
      contractText: '',
      counterpartyPubkey: '',
    },
  });

  const onSubmit = async (data: CreateContractForm) => {
    try {
      // Convert npub to hex if needed
      let pubkeyHex = data.counterpartyPubkey;
      if (data.counterpartyPubkey.startsWith('npub1')) {
        try {
          const decoded = nip19.decode(data.counterpartyPubkey);
          if (decoded.type === 'npub') {
            pubkeyHex = decoded.data;
          }
        } catch {
          throw new Error('Invalid npub format');
        }
      }

      const uuid = await createDraft({
        contractText: data.contractText,
        counterpartyPubkey: pubkeyHex,
        expirationDate: data.expirationDate ? Math.floor(data.expirationDate.getTime() / 1000).toString() : undefined,
      });

      toast({
        title: 'Contract draft created',
        description: `Contract ${uuid.split('-')[1]?.slice(0, 8)} has been created successfully.`,
      });

      form.reset();
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to create contract:', error);
      toast({
        title: 'Failed to create contract',
        description: 'There was an error creating your contract. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handlePubkeyPaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const cleanText = text.trim();

      // Check if it's a hex pubkey (64 characters)
      if (/^[a-fA-F0-9]{64}$/.test(cleanText)) {
        form.setValue('counterpartyPubkey', cleanText);
        return;
      }

      // Check if it's an npub
      if (cleanText.startsWith('npub1')) {
        try {
          const decoded = nip19.decode(cleanText);
          if (decoded.type === 'npub') {
            form.setValue('counterpartyPubkey', cleanText);
            return;
          }
        } catch {
          // Fall through to error
        }
      }

      toast({
        title: 'Invalid public key format',
        description: 'Please paste a valid hex public key (64 characters) or npub.',
        variant: 'destructive',
      });
    } catch {
      toast({
        title: 'Failed to read clipboard',
        description: 'Please paste the public key manually.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Contract</DialogTitle>
          <DialogDescription>
            Create a new contract draft that can be negotiated and signed by both parties.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="contractText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contract Text</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter the contract terms and conditions..."
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Describe the agreement terms, obligations, and conditions clearly.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="counterpartyPubkey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Counterparty Public Key</FormLabel>
                  <FormControl>
                    <div className="flex space-x-2">
                      <Input
                        placeholder="Enter hex public key or npub..."
                        className="font-mono text-sm"
                        {...field}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handlePubkeyPaste}
                        className="shrink-0"
                      >
                        Paste
                      </Button>
                    </div>
                  </FormControl>
                  <FormDescription>
                    The public key (hex format) or npub of the other party who will sign this contract.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="expirationDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Expiration Date (Optional)</FormLabel>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                          field.onChange(date);
                          setCalendarOpen(false);
                        }}
                        disabled={(date) =>
                          date < new Date() || date < new Date('1900-01-01')
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    When this contract should expire or be fulfilled.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Draft
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
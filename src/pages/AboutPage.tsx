import { Link } from 'react-router-dom';
import { useSeoMeta } from '@unhead/react';
import { ArrowLeft, FileText, Users, CheckCircle, Hash, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RelayStatus } from '@/components/RelayStatus';

export function AboutPage() {
  useSeoMeta({
    title: 'About Attestr Protocol - Mutual Agreement Protocol on Nostr',
    description: 'Learn about the Attestr Protocol - a decentralized system for creating, signing, and verifying mutual agreements on the Nostr network.',
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 pb-safe-area-inset-bottom max-w-4xl">
        <div className="mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Contracts
            </Button>
          </Link>
        </div>

        <div className="space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              About Attestr Protocol
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              A decentralized protocol for mutual agreements on Nostr that enables two parties to
              cryptographically sign statements, timestamp them, and later attest whether they were honored.
            </p>
            <p className="text-lg text-muted-foreground">
              A work in progress by{' '}
              <a
                href="https://njump.me/npub19ma2w9dmk3kat0nt0k5dwuqzvmg3va9ezwup0zkakhpwv0vcwvcsg8axkl"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 underline"
              >
                Vinney
              </a>
            </p>
          </div>

          {/* Planned Features */}
          <div className="border-2 border-red-500 rounded-lg p-6 bg-red-50 dark:bg-red-950/20">
            <h2 className="text-2xl font-bold text-red-800 dark:text-red-200 mb-4">
              Planned Features
            </h2>
            <ul className="space-y-2 text-red-700 dark:text-red-300">
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>
                  Timestamping with OpenTimestamps (
                  <a
                    href="https://nostrhub.io/03/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-red-800 dark:hover:text-red-200"
                  >
                    https://nostrhub.io/03/
                  </a>
                  )
                </span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>
                  Third-party "notary/arbitrator" support. This party would write the agreement and two other parties would be the signatories
                </span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>Arbitrary signers (not just two)</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>
                  More robust agreements - like hashes of collections of Blossom files, pdfs, etc.
                </span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">•</span>
                <span>
                  Relay selection - pull from NIP-65 profile relays, choose one-off relay, publish to known "public relays", re-broadcast, etc
                </span>
              </li>
            </ul>
          </div>

          {/* Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Protocol Overview</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Attestr is a protocol built on Nostr that allows <strong>two parties to mutually sign a statement or promise</strong>,
                timestamp it, and later attest whether it was honored. It uses existing Nostr primitives (events, tags, signatures)
                and optionally integrates OpenTimestamps for third-party timestamping.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="text-center p-4 border rounded-lg">
                  <Hash className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                  <h3 className="font-semibold">Cryptographic</h3>
                  <p className="text-sm text-muted-foreground">SHA-256 hashes ensure contract integrity</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <Users className="h-8 w-8 mx-auto mb-2 text-green-600" />
                  <h3 className="font-semibold">Decentralized</h3>
                  <p className="text-sm text-muted-foreground">No central authority required</p>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                  <h3 className="font-semibold">Verifiable</h3>
                  <p className="text-sm text-muted-foreground">Publicly auditable on Nostr</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Event Kinds */}
          <Card>
            <CardHeader>
              <CardTitle>Event Kinds</CardTitle>
              <CardDescription>
                Attestr uses three custom Nostr event kinds to manage the contract lifecycle
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start space-x-4 p-4 border rounded-lg">
                  <Badge variant="outline" className="mt-1">18973</Badge>
                  <div className="flex-1">
                    <h4 className="font-semibold">Draft Version</h4>
                    <p className="text-sm text-muted-foreground">
                      Replaceable drafts during negotiation. Each party can update their draft
                      by publishing new events with the same UUID.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-4 border rounded-lg">
                  <Badge variant="outline" className="mt-1">30677</Badge>
                  <div className="flex-1">
                    <h4 className="font-semibold">Agreement Commitment</h4>
                    <p className="text-sm text-muted-foreground">
                      Each party signs the agreed hash. When both parties have signed the same hash,
                      the contract is considered mutually agreed.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-4 border rounded-lg">
                  <Badge variant="outline" className="mt-1">35319</Badge>
                  <div className="flex-1">
                    <h4 className="font-semibold">Outcome Attestation</h4>
                    <p className="text-sm text-muted-foreground">
                      Each party marks the contract as "honored" or "disputed" after the
                      contract terms should have been fulfilled.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contract Lifecycle */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5" />
                <span>Contract Lifecycle</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">1</span>
                  </div>
                  <div>
                    <h4 className="font-semibold">Negotiation</h4>
                    <p className="text-sm text-muted-foreground">
                      Each party posts replaceable drafts (kind 18973) until final text is agreed.
                      Parties can edit their drafts by publishing new events with the same UUID.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">2</span>
                  </div>
                  <div>
                    <h4 className="font-semibold">Commitment</h4>
                    <p className="text-sm text-muted-foreground">
                      Both parties post kind 30677 events signing the same agreement_hash.
                      Once committed, drafts can no longer be edited.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-purple-600 dark:text-purple-400">3</span>
                  </div>
                  <div>
                    <h4 className="font-semibold">Outcome</h4>
                    <p className="text-sm text-muted-foreground">
                      After maturity, parties post kind 35319 events with "honored" or "disputed"
                      to attest whether the contract terms were fulfilled.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Relay Configuration */}
          <RelayStatus />

          {/* Core Concepts */}
          <Card>
            <CardHeader>
              <CardTitle>Core Concepts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Contract UUID (d tag)</h4>
                <p className="text-sm text-muted-foreground">
                  A globally unique identifier for the contract that appears in all events
                  to allow easy filtering using <code className="bg-muted px-1 rounded">#d</code> queries.
                </p>
              </div>

              <Separator />

              <div>
                <h4 className="font-semibold mb-2">Agreement Hash (sha256 tag)</h4>
                <p className="text-sm text-muted-foreground">
                  SHA-256 hash of the final contract text (canonicalized). Both parties sign
                  the same hash to establish mutual agreement.
                </p>
              </div>

              <Separator />

              <div>
                <h4 className="font-semibold mb-2">Verification Logic</h4>
                <p className="text-sm text-muted-foreground">
                  A contract is considered mutually agreed when two distinct pubkeys have
                  published commitment events with the same UUID and agreement hash.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Technical Details */}
          <Card>
            <CardHeader>
              <CardTitle>Technical Implementation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Agreement Hash Computation</h4>
                <div className="bg-muted p-4 rounded-lg">
                  <code className="text-sm">
                    {`function computeAgreementHash(contractText) {
  const normalized = contractText.trim().replace(/\\r\\n/g, '\\n');
  return sha256(normalized);
}`}
                  </code>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Contract UUID Format</h4>
                <p className="text-sm text-muted-foreground">
                  Contract UUIDs follow the format <code className="bg-muted px-1 rounded">attestr-{`{uuid-v4}`}</code>
                  to ensure global uniqueness and easy identification.
                </p>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Relay Recommendations</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Relays should index events by UUID (d tag)</li>
                  <li>• Clients subscribe using #d=[uuid] to fetch all events for a contract</li>
                  <li>• Clients must verify that two distinct pubkeys signed the same UUID + hash</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Footer */}
          <div className="text-center text-sm text-muted-foreground">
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
      </div>
    </div>
  );
}

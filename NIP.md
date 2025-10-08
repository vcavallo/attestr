NIP-XXXX
=========

Attestr: Mutual Agreement Protocol
-----------------------------------

`draft` `optional`

This NIP defines a set of event kinds for implementing "Attestr", a decentralized mutual agreement system that allows two parties to negotiate, commit to, and attest the outcome of a contract or promise. The protocol leverages Nostr's signature mechanism to create cryptographically verifiable agreements with optional OpenTimestamps integration.

## Abstract

Attestr enables two parties to jointly sign the hash of an agreement statement, timestamp it, and later post whether the agreement was honored or disputed. It defines one replaceable event kind (18973), and two parameterized replaceable event kinds (30677, 35319) that support the complete lifecycle from negotiation through final attestation. All coordination happens on Nostr, with agreement integrity secured through SHA-256 hashing and Nostr signatures.

## Specification

### Overview of the Workflow

1. Both parties negotiate terms through replaceable draft events (kind 18973)
2. Once terms are agreed, each party publishes a commitment (kind 30677) signing the same agreement hash
3. After the optional conclusion date, each party publishes an outcome attestation (kind 35319) marking the agreement as honored or disputed
4. Optional OpenTimestamps proofs may be included for third-party timestamping

### Kind 18973: Draft Version

**Replaceable event** used during the negotiation phase. Each party can update their draft proposal by publishing a new event, with only the latest version being stored.

```json
{
  "kind": 18973,
  "content": "Draft contract text goes here",
  "tags": [
    ["d", "<contract-uuid>"],
    ["p", "<counterparty-pubkey>", "<optional recommended relay URL>"],
    ["attestr-conclusion-date", "<unix-timestamp>"],
    ["alt", "Attestr contract draft"]
  ]
}
```

#### Tags:

- `d`: Contract UUID (typically in format `attestr-<uuid-v4>`)
- `p`: Counterparty's public key with optional relay hint
- `attestr-conclusion-date`: Optional maturity date as UNIX timestamp (string)
  - Note: We use `attestr-conclusion-date` instead of NIP-40's `expiration` tag to avoid automatic relay rejection after the date
- `alt`: Human-readable description per NIP-31

**Behavior:** Since kind 18973 is replaceable (10000 ≤ kind < 20000), only the latest draft from each party is stored by relays. This keeps negotiation focused on current positions without cluttering storage with outdated proposals.

### Kind 30677: Agreement Commitment

**Parameterized replaceable event** that represents a party's signed commitment to the final agreed contract hash.

```json
{
  "kind": 30677,
  "content": "agreement_hash=<sha256-hash>",
  "tags": [
    ["d", "<contract-uuid>"],
    ["sha256", "<hash-of-final-contract-text>"],
    ["p", "<counterparty-pubkey>", "<optional recommended relay URL>"],
    ["attestr-conclusion-date", "<unix-timestamp>"],
    ["ots", "<base64-encoded-opentimestamps-proof>"],
    ["alt", "Attestr agreement commitment"]
  ]
}
```

#### Tags:

- `d`: Contract UUID (must match the UUID from draft phase)
- `sha256`: SHA-256 hash of the final normalized contract text
- `p`: Counterparty's public key with optional relay hint
- `attestr-conclusion-date`: Optional maturity date as UNIX timestamp
- `ots`: Optional Base64-encoded OpenTimestamps proof for third-party timestamping
- `alt`: Human-readable description per NIP-31

**Content format:** The content field contains `agreement_hash=<hash>` where `<hash>` is the SHA-256 hash of the contract text.

### Kind 35319: Outcome Attestation

**Parameterized replaceable event** that documents whether a party believes the contract was honored or disputed.

```json
{
  "kind": 35319,
  "content": "honored",
  "tags": [
    ["d", "<contract-uuid>"],
    ["sha256", "<hash-of-original-contract>"],
    ["p", "<counterparty-pubkey>", "<optional recommended relay URL>"],
    ["alt", "Attestr outcome attestation"]
  ]
}
```

#### Tags:

- `d`: Contract UUID (must match the UUID from commitment phase)
- `sha256`: SHA-256 hash of the original contract (must match commitment hash)
- `p`: Counterparty's public key with optional relay hint
- `alt`: Human-readable description per NIP-31

**Content values:**
- `"honored"`: The party attests that the agreement was fulfilled
- `"disputed"`: The party attests that the agreement was not fulfilled

## Contract Lifecycle

### Phase 1: Negotiation

Both parties exchange replaceable draft events (kind 18973) until final terms are agreed:

- Each party publishes kind 18973 events with the same contract UUID
- Parties can update their drafts by publishing new events (replaceable behavior)
- Only the latest draft from each party is stored by relays
- Negotiation continues until both parties are satisfied with current terms

### Phase 2: Commitment

Both parties publish commitments (kind 30677) signing the same agreement hash:

- Each party computes the SHA-256 hash of the normalized contract text
- Both parties must sign the **exact same hash** for the contract to be valid
- Once committed, drafts should no longer be edited
- Commitments may include optional OpenTimestamps proofs

### Phase 3: Outcome Attestation

After the optional conclusion date, parties publish outcome attestations (kind 35319):

- Each party independently attests whether the agreement was honored
- Attestations reference the original agreement hash for verification
- Possible outcomes:
  - Both parties attest `"honored"`: Full agreement
  - One or both parties attest `"disputed"`: Disagreement on outcome

## Agreement Hash Computation

The agreement hash is computed as SHA-256 of the normalized contract text to ensure both parties sign identical content:

```javascript
function computeAgreementHash(contractText) {
  // Normalize line endings and trim whitespace
  const normalized = contractText.trim().replace(/\r\n/g, '\n');
  return sha256(normalized);
}
```

**Normalization steps:**
1. Trim leading and trailing whitespace
2. Convert Windows line endings (CRLF) to Unix line endings (LF)
3. Compute SHA-256 hash of the resulting string

## Verification

### Valid Mutual Agreement

A contract is considered mutually agreed when:

1. Two distinct pubkeys have published kind 30677 events
2. Both events have the same contract UUID (`d` tag)
3. Both events have the **exact same** agreement hash (`sha256` tag)
4. Both events reference each other's pubkey in the `p` tag

### Valid Outcome Attestation

An outcome attestation is valid when:

1. The party published a kind 35319 event
2. The event's UUID (`d` tag) matches a valid commitment
3. The event's hash (`sha256` tag) matches the commitment hash
4. The event's counterparty (`p` tag) matches the commitment counterparty

## Contract UUID Format

Contract UUIDs should be globally unique identifiers. The recommended format is:

```
attestr-<uuid-v4>
```

Example: `attestr-550e8400-e29b-41d4-a716-446655440000`

## Client Behavior

### Basic Client Requirements

Clients implementing Attestr should:

1. Enable users to create and edit draft contracts during negotiation
2. Display both parties' latest drafts side-by-side for comparison
3. Compute and display the agreement hash before commitment
4. Verify that both parties have signed the same hash before showing as "committed"
5. Allow parties to attest outcomes after the conclusion date
6. Display the status of agreements (negotiating, committed, honored, disputed)

### Draft Phase Interface

Clients should:

1. Allow users to author contract text in a text editor
2. Display the counterparty's latest draft version
3. Show when drafts were last updated (via event timestamps)
4. Compute and display the current draft's hash
5. Allow users to replace their draft by publishing a new event

### Commitment Phase Interface

Clients should:

1. Show a clear summary of what is being committed to
2. Display the computed agreement hash prominently
3. Require user confirmation before publishing commitment events
4. Verify that the counterparty's commitment hash matches before showing "mutual agreement"
5. Optionally support OpenTimestamps proof generation and attachment

### Outcome Phase Interface

Clients should:

1. Show agreements that have reached their conclusion date
2. Display both parties' attestations when available
3. Allow filtering by outcome status (pending, honored, disputed, mixed)
4. Show the timeline of events (drafts → commitment → attestation)
5. Enable verification of all hashes and signatures

## Relay Behavior

Relays implementing Attestr support should:

1. Store replaceable events (kind 18973) following standard Nostr replaceable event behavior
2. Store parameterized replaceable events (kinds 30677, 35319) following NIP-33 behavior
3. Support efficient querying by:
   - Contract UUID (via `#d` tag filters)
   - Counterparty pubkey (via `#p` tag filters)
   - Agreement hash (via custom `#sha256` tag filters if supported)
4. Optionally maintain historical versions of draft events for auditing purposes
   - While not required, historical drafts can help resolve disputes
   - Relays may charge premium fees for this archival service

## Security Considerations

### Hash Verification

Clients must verify that:
- Both parties' commitment events reference the same SHA-256 hash
- The hash matches the actual contract text when displayed
- The counterparty pubkeys are correctly referenced in all events

### Signature Verification

All events must be properly signed according to NIP-01:
- Verify event signatures before displaying any agreement data
- Ensure the pubkey in each event matches the claimed party

### Timestamp Integrity

When using OpenTimestamps:
- Verify OTS proofs using OpenTimestamps validation tools
- Display the blockchain-anchored timestamp when available
- Note that OTS proofs provide stronger temporal evidence than Nostr timestamps alone

## Privacy Considerations

### Public Agreements

All agreement data (drafts, commitments, attestations) are **publicly visible** on Nostr relays:
- Contract text is stored in plaintext in kind 18973 events
- Consider this protocol suitable only for agreements that can be public
- For sensitive agreements, consider using NIP-04 or NIP-44 encryption (future work)

### Pseudonymous Parties

Parties are identified by Nostr pubkeys:
- Parties may use dedicated pubkeys for different agreements
- Link between agreements is based on pubkey reuse
- Consider pseudonymous key management strategies for privacy

## Example Flow

### 1. Initial Draft (Party A)

```json
{
  "kind": 18973,
  "pubkey": "alice-pubkey",
  "content": "Party A agrees to deliver 1000 widgets to Party B by March 1, 2025, in exchange for 5000 sats.",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["p", "bob-pubkey", "wss://relay.example.com"],
    ["attestr-conclusion-date", "1740873600"],
    ["alt", "Attestr contract draft"]
  ]
}
```

### 2. Counter Draft (Party B)

```json
{
  "kind": 18973,
  "pubkey": "bob-pubkey",
  "content": "Party A agrees to deliver 1000 widgets to Party B by March 1, 2025, in exchange for 5000 sats. Payment due within 30 days of delivery.",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["p", "alice-pubkey", "wss://relay.example.com"],
    ["attestr-conclusion-date", "1740873600"],
    ["alt", "Attestr contract draft"]
  ]
}
```

### 3. Revised Draft (Party A accepts B's changes)

```json
{
  "kind": 18973,
  "pubkey": "alice-pubkey",
  "content": "Party A agrees to deliver 1000 widgets to Party B by March 1, 2025, in exchange for 5000 sats. Payment due within 30 days of delivery.",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["p", "bob-pubkey", "wss://relay.example.com"],
    ["attestr-conclusion-date", "1740873600"],
    ["alt", "Attestr contract draft"]
  ]
}
```

### 4. Commitment (Party A)

```json
{
  "kind": 30677,
  "pubkey": "alice-pubkey",
  "content": "agreement_hash=a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["sha256", "a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8"],
    ["p", "bob-pubkey", "wss://relay.example.com"],
    ["attestr-conclusion-date", "1740873600"],
    ["alt", "Attestr agreement commitment"]
  ]
}
```

### 5. Commitment (Party B)

```json
{
  "kind": 30677,
  "pubkey": "bob-pubkey",
  "content": "agreement_hash=a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["sha256", "a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8"],
    ["p", "alice-pubkey", "wss://relay.example.com"],
    ["attestr-conclusion-date", "1740873600"],
    ["alt", "Attestr agreement commitment"]
  ]
}
```

### 6. Outcome Attestation (Party A - Honored)

```json
{
  "kind": 35319,
  "pubkey": "alice-pubkey",
  "content": "honored",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["sha256", "a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8"],
    ["p", "bob-pubkey", "wss://relay.example.com"],
    ["alt", "Attestr outcome attestation"]
  ]
}
```

### 7. Outcome Attestation (Party B - Honored)

```json
{
  "kind": 35319,
  "pubkey": "bob-pubkey",
  "content": "honored",
  "tags": [
    ["d", "attestr-550e8400-e29b-41d4-a716-446655440000"],
    ["sha256", "a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8"],
    ["p", "alice-pubkey", "wss://relay.example.com"],
    ["alt", "Attestr outcome attestation"]
  ]
}
```

## Use Cases

Attestr is suitable for various scenarios where mutual commitment and attestation are valuable:

- **Service agreements**: Freelance work contracts with clear deliverables
- **Peer-to-peer trades**: Physical or digital goods exchanges
- **Loan agreements**: Personal loans with repayment terms
- **Rental agreements**: Short-term equipment or property rentals
- **Collaborative projects**: Joint venture terms and deliverables
- **Informal contracts**: Any mutual promise that benefits from public timestamping

## Limitations

This protocol does **not**:
- Provide legal enforcement (it's a social/reputation layer)
- Handle payments or escrow (consider NIP-57 zaps or external systems)
- Resolve disputes (both parties can attest differently)
- Guarantee privacy (all data is public unless encrypted)
- Prevent malicious attestations (reputation is based on history)

## Future Extensions

Potential enhancements to this protocol:

1. **Encrypted agreements**: Use NIP-04 or NIP-44 for private contract text
2. **Multi-party agreements**: Support more than two signers
3. **Witness signatures**: Allow third parties to witness commitments
4. **Dispute resolution**: Standard format for arbitration events
5. **Template contracts**: Standardized contract formats with variables
6. **Reputation aggregation**: Track user attestation history across contracts

## References

- [NIP-01: Basic protocol flow description](https://github.com/nostr-protocol/nips/blob/master/01.md)
- [NIP-31: Dealing with unknown event kinds](https://github.com/nostr-protocol/nips/blob/master/31.md)
- [NIP-33: Parameterized Replaceable Events](https://github.com/nostr-protocol/nips/blob/master/33.md)
- [NIP-40: Expiration Timestamp](https://github.com/nostr-protocol/nips/blob/master/40.md)
- [OpenTimestamps](https://opentimestamps.org/)

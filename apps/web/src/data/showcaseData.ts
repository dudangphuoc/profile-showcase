import type { RuntimePrismSpec } from '../types/RuntimePrismSpec';
import type { SessionSpec } from '../types/SessionSpec';

export const RUNTIME_BLADES: RuntimePrismSpec[] = [
  {
    id: 'dotnet',
    code: '01',
    label: '.NET / C#',
    tenure: '8+ Years',
    accentHex: '#D97706',
    summary: 'Clean Architecture, sealed CQRS handlers, externalized SQL, and Native AOT readiness.',
    items: ['C# / .NET', 'Minimal APIs', 'CQRS Mediator', 'Native AOT'],
    xOffset: -0.57,
    zOffset: 0
  },
  {
    id: 'golang',
    code: '02',
    label: 'Golang gRPC',
    tenure: '2 Years',
    accentHex: '#D97706',
    summary: 'Gin, Fiber, Echo, streaming gRPC multiplexers, and bounded worker pools.',
    items: ['Gin · Fiber · Echo', 'gRPC / Protobuf', 'Context Deadlines', 'sync.Pool'],
    xOffset: -0.19,
    zOffset: 0
  },
  {
    id: 'nodejs',
    code: '03',
    label: 'Node.js / TS',
    tenure: '2 Years',
    accentHex: '#D97706',
    summary: 'NestJS and Express BFFs, streaming gRPC-Web adapters, React, Next.js, and WebGL.',
    items: ['NestJS & Express', 'Next.js & React', 'Strict TypeScript', 'Demand WebGL'],
    xOffset: 0.19,
    zOffset: 0
  },
  {
    id: 'ai',
    code: '04',
    label: 'Python & MAF',
    tenure: 'Production',
    accentHex: '#D97706',
    summary: 'Deterministic DAG workflows, MCP/A2A gateways, persisted checkpoints, and guardrails.',
    items: ['Python', 'Microsoft Agent Framework', 'MCP / A2A', 'PII Guardrails'],
    xOffset: 0.57,
    zOffset: 0
  }
];

export const SESSIONS: SessionSpec[] = [
  {
    index: 0,
    code: '01',
    shortLabel: 'Blueprint',
    tierTag: 'S01 · 7-Tier Exploded Blueprint',
    title: 'Distributed Systems & AI Platform Architecture',
    subtitle: 'Vu Vo Hoang · Ho Chi Minh City, Vietnam · Senior Software Engineer (8+ Years)',
    body: 'Engineering fault-isolated distributed systems, high-throughput event pipelines, and auditable multi-agent AI platforms built for production longevity. Across seven vertical tiers, every layer enforces explicit architectural invariants: offline-capable edge autonomy, isolated tenant storage, schema-strict broker contracts, polyglot runtime specialization, ACL-scoped hybrid retrieval, and live control-plane governance.',
    invariantTitle: 'PRODUCTION SCALE',
    invariantText: '2,000+ Tenant Nodes · 100K Endpoints · ~10K msg/s · <5s E2E telemetry · 80%+ faster onboarding.',
    mechanismTitle: 'POLYGLOT STACK',
    mechanismText: '.NET / C# (8+ yrs), Golang (2 yrs), Node.js / TS (2 yrs), Python, MAF, Qdrant, Memgraph, AWS & Kubernetes.',
    progressStart: 0.0,
    progressEnd: 0.07,
    progressStop: 0.0,
    leaders: [
      { id: 't7', code: 'T7', label: 'Control Plane & Canopy', detail: 'Isolated features · live policy · CI gates' },
      { id: 't6', code: 'T6', label: 'Hybrid Grounding Matrix', detail: 'Vector + entity graph · pre-retrieval ACL' },
      { id: 't5', code: 'T5', label: 'Polyglot Compute Bay', detail: '.NET · Go · Node.js · Python & MAF' },
      { id: 't4', code: 'T4', label: 'Stream Ingestion Rotor', detail: '24 copper toroids · 80 I/O fins' },
      { id: 't3', code: 'T3', label: 'Broker Messaging Bus', detail: 'Protobuf contracts · outbox · RPC' },
      { id: 't2', code: 'T2', label: 'Polyglot Persistence', detail: 'Tenant vaults · 4-quadrant engines' },
      { id: 't1', code: 'T1', label: 'Edge Mesh Chassis', detail: '12 copper busbars · autonomous topology', highlight: true }
    ]
  },
  {
    index: 1,
    code: '02',
    shortLabel: 'Edge Mesh',
    tierTag: 'S02 · T1A Edge Mesh Chassis',
    title: 'Edge-Autonomous & Cloud-Symmetric Topology',
    subtitle: 'T1A · Edge Chassis · Offline Resilience · Private Mesh',
    body: 'Local edge hosts execute core workloads autonomously without WAN dependency while running the exact same modular host and domain binaries as the cloud control plane. Eliminating forked edge codebases prevents behavioral drift; when connectivity returns, state snapshots and configuration releases reconcile idempotently over encrypted private mesh links.',
    invariantTitle: 'ARCHITECTURAL INVARIANT',
    invariantText: 'Zero forked edge codebases; local nodes sustain writes offline and converge cleanly when WAN links recover.',
    mechanismTitle: 'RUNTIME MECHANISM',
    mechanismText: 'Symmetric modular host binaries paired with encrypted private mesh tunnels and idempotent snapshot reconciliation.',
    progressStart: 0.07,
    progressEnd: 0.14,
    progressStop: 0.075,
    leaders: [
      { id: 't1a', code: 'T1A', label: 'Mesh Base Chassis', detail: '12 copper busbars · symmetric edge/cloud host', highlight: true },
      { id: '1a', code: '1.A', label: 'Encrypted Mesh Plane', detail: 'Offline-first local hub · idempotent sync' }
    ]
  },
  {
    index: 2,
    code: '03',
    shortLabel: 'Tenant Vaults',
    tierTag: 'S03 · T2A Tenant Vaults',
    title: 'Tenant Isolation Boundaries & Additive Schemas',
    subtitle: 'T2A · Blast-Radius Isolation · Fail-Closed Scoping · Append-Only DDL',
    body: 'Isolation strategy follows blast-radius trade-offs: physically dedicated tenant databases across relational engines when independent backups, noisy-neighbor containment, and staged rollouts are mandatory; fail-closed row predicates or RLS strictly for shared control catalogs and cloud replicas. Tenant identity binds exclusively from verified auth tokens, never client inputs, while strictly additive migrations keep older edge versions live.',
    invariantTitle: 'ISOLATION BOUNDARY',
    invariantText: 'Dedicated database-per-tenant for blast-radius isolation; fail-closed row predicates reserved strictly for shared catalogs.',
    mechanismTitle: 'SCHEMA GOVERNANCE',
    mechanismText: 'Verified JWT-only tenant resolution paired with append-only, backward-compatible DDL migrations across fleet versions.',
    progressStart: 0.14,
    progressEnd: 0.21,
    progressStop: 0.15,
    leaders: [
      { id: 't2a', code: 'T2A', label: '36 Tenant Vaults', detail: 'Dedicated DB-per-tenant · independent backup & rollout', highlight: true },
      { id: 't1b', code: 'T1B', label: '8 Brass Standoffs', detail: 'Auth-bound scoping · additive up/down DDL' }
    ]
  },
  {
    index: 3,
    code: '04',
    shortLabel: 'Data Banks',
    tierTag: 'S04 · T2B Persistence Banks',
    title: 'Workload-Matched Persistence & Read/Write Split',
    subtitle: 'T2B · CQRS Sessions · ACID · Cache · Columnar · Vector/Graph',
    body: 'Enforcing distinct read-only query sessions and transactional write sessions at the handler boundary prevents read contention from locking OLTP state and supports independent read replicas. Across the storage layer, workloads route to purpose-built engines—relational ACID stores with externalized typed SQL files, sub-millisecond caches, columnar time-series analytics, and hybrid vector-graph indexes.',
    invariantTitle: 'SESSION SEPARATION',
    invariantText: 'Read handlers bind strictly to read-only sessions; write handlers isolate mutations inside explicit ACID transactions.',
    mechanismTitle: 'ENGINE ROUTING',
    mechanismText: 'Externalized typed .sql files for relational OLTP, Redis hot state, ClickHouse columnar rollups, and Qdrant/Memgraph indexes.',
    progressStart: 0.21,
    progressEnd: 0.28,
    progressStop: 0.225,
    leaders: [
      { id: 't2b1', code: 'T2B.1', label: 'Relational ACID Store', detail: 'Write/read session split · externalized .sql', highlight: true },
      { id: 't2b2', code: 'T2B.2', label: 'Low-Latency Cache', detail: 'Hot operational state · distributed locks' },
      { id: 't2b3', code: 'T2B.3', label: 'Columnar Analytics', detail: 'Append-heavy time-series · fast aggregations' },
      { id: 't2b4', code: 'T2B.4', label: 'Vector + Entity Graph', detail: 'Dense embeddings · multi-hop relations' }
    ]
  },
  {
    index: 4,
    code: '05',
    shortLabel: 'Broker Bus',
    tierTag: 'S05 · T3 Messaging Bus',
    title: 'Broker-Mediated Messaging & Protobuf Contracts',
    subtitle: 'T3 · Zero Server-to-Server HTTP · Protobuf · Outbox · RPC',
    body: 'Internal business services never chain synchronous HTTP calls—HTTP stays confined to end-user and device ingress. Inter-service communication traverses durable brokers over schema-strict Protobuf envelopes: asynchronous domain events commit via transactional outbox with idempotent handlers, while synchronous dependencies execute as broker request-reply RPC backed by explicit idempotency keys.',
    invariantTitle: 'MESSAGING CONTRACT',
    invariantText: 'Zero internal business HTTP hops; every inter-service boundary validates against versioned Protobuf definitions.',
    mechanismTitle: 'DELIVERY GUARANTEE',
    mechanismText: 'Transactional outbox commits with at-least-once broker dispatch, deduplicated consumers, and keyed request-reply RPC.',
    progressStart: 0.28,
    progressEnd: 0.35,
    progressStop: 0.3,
    leaders: [
      { id: 't3a', code: 'T3.A', label: 'Broker Ring Mesh', detail: 'Zero internal HTTP · durable event & RPC bus', highlight: true },
      { id: 't3b', code: 'T3.B', label: 'Protobuf Contracts', detail: 'Single source of truth · outbox & idempotency' }
    ]
  },
  {
    index: 5,
    code: '06',
    shortLabel: 'Stream Rotor',
    tierTag: 'S06 · T4 Ingestion Rotor',
    title: 'High-Concurrency Binary & Stream Ingestion',
    subtitle: 'T4 · 100K Endpoints · ~10K msg/s · <5s E2E · Backpressure',
    body: 'Non-blocking socket multiplexing, compact binary protocol framing, and streaming batch parsers absorb continuous device and ledger bursts (~10K messages/sec across 100K endpoints). Bounded queues apply explicit backpressure upstream while reference-based deduplication and batched persistence prevent duplicate accounting and keep end-to-end ingestion latency under five seconds.',
    invariantTitle: 'THROUGHPUT SLO',
    invariantText: 'Sustain ~10K messages/sec across 100K connected endpoints at 99% uptime and under 5-second end-to-end latency.',
    mechanismTitle: 'BACKPRESSURE PIPELINE',
    mechanismText: 'Binary JT808/NDJSON stream decoders feeding bounded channels, reference-key deduplication, and bulk persistence batches.',
    progressStart: 0.35,
    progressEnd: 0.42,
    progressStop: 0.375,
    leaders: [
      { id: 't4', code: 'T4', label: 'Stream Ingestion Rotor', detail: '24 copper toroids · compact binary framing', highlight: true },
      { id: 't4io', code: 'T4.IO', label: '80 I/O Transceiver Fins', detail: 'Bounded backpressure · reference deduplication' }
    ]
  },
  {
    index: 6,
    code: '07',
    shortLabel: '.NET CQRS',
    tierTag: 'S07 · T5 Blade 01',
    title: 'Clean Architecture & CQRS Core (.NET / C#)',
    subtitle: 'T5 · Blade 01 · 8+ Years · Clean Architecture · CQRS · Native AOT',
    body: 'Enforcing strict dependency inversion where pure, I/O-free domain models never touch infrastructure. Thin minimal endpoints declare explicit authorization and dispatch sealed commands and queries through a mediator into single-responsibility handlers, paired with segregated read/write sessions, externalized SQL assets, and reflection-free, Native AOT-ready execution paths.',
    invariantTitle: 'LAYER DISCIPLINE',
    invariantText: 'Domain remains I/O-free; thin Minimal APIs enforce route authorization and delegate exclusively to sealed CQRS handlers.',
    mechanismTitle: 'AOT EXECUTION',
    mechanismText: 'Source-generated JSON contexts, externalized .sql query files, zero runtime reflection, and compile-time architecture gates.',
    progressStart: 0.42,
    progressEnd: 0.5,
    progressStop: 0.45,
    bladeId: 'dotnet',
    leaders: [
      { id: '51d', code: '5.1D', label: 'Clamp & Amber Index', detail: 'Compile-time boundaries · Native AOT ready' },
      { id: '51c', code: '5.1C', label: 'Dual Pipes & 14 Ti Fins', detail: 'Read/write session split · .sql assets', highlight: true },
      { id: '51b', code: '5.1B', label: '8-Core .NET Die', detail: 'Pure I/O-free domain · sealed CQRS handlers' },
      { id: '51a', code: '5.1A', label: '16-Pin Edge Sled', detail: 'Minimal API endpoints · explicit route authz' }
    ]
  },
  {
    index: 7,
    code: '08',
    shortLabel: 'Go gRPC',
    tierTag: 'S08 · T5 Blade 02',
    title: 'Low-Latency Network & RPC Services (Golang)',
    subtitle: 'T5 · Blade 02 · 2 Years · Gin · Fiber · Echo · gRPC / Protobuf',
    body: 'Deploying Go across Gin, Fiber, Echo, and streaming gRPC services where connection concurrency and p99 tail latency constrain system capacity. Lightweight goroutines, bounded worker pools, strict context-deadline propagation, and memory-pooled buffers paired with zero-ambiguity Protobuf contracts keep infrastructure daemons and RPC multiplexers lean under sustained load.',
    invariantTitle: 'CONCURRENCY SAFETY',
    invariantText: 'Every goroutine pool is bounded and wired to context deadlines to eliminate leaked sockets and tail-latency spikes.',
    mechanismTitle: 'LOW-GC RUNTIME',
    mechanismText: 'Gin, Fiber, and Echo ingress handlers paired with streaming gRPC/Protobuf multiplexers and sync.Pool buffer reuse.',
    progressStart: 0.5,
    progressEnd: 0.57,
    progressStop: 0.525,
    bladeId: 'golang',
    leaders: [
      { id: '52d', code: '5.2D', label: 'Clamp & Amber Index', detail: 'Lean runtime · predictable p99 latency' },
      { id: '52c', code: '5.2C', label: 'Thermal Pipe Array', detail: 'Context deadlines · sync.Pool buffers', highlight: true },
      { id: '52b', code: '5.2B', label: 'gRPC Crossbar Die', detail: 'Bounded goroutine pools · Protobuf RPC' },
      { id: '52a', code: '5.2A', label: '16-Pin Rail Sled', detail: 'Gin · Fiber · Echo edge ingress' }
    ]
  },
  {
    index: 8,
    code: '09',
    shortLabel: 'Node / TS',
    tierTag: 'S09 · T5 Blade 03',
    title: 'Type-Safe BFF & Reactive UI (Node.js / TS)',
    subtitle: 'T5 · Blade 03 · 2 Years · NestJS · Express · Next.js · React · WebGL',
    body: 'Bridging backend protocols and interactive clients across NestJS, Express, React, and Next.js with strict TypeScript contracts backed by runtime boundary validation. Non-blocking event-loop BFFs orchestrate streaming gRPC-Web and real-time payloads while keeping WebGL scenes demand-driven and UI motion strictly compositor-bound for smooth frame pacing.',
    invariantTitle: 'END-TO-END TYPES',
    invariantText: 'Strict TypeScript contracts validated at runtime boundaries; zero idle GPU burn via demand-driven WebGL rendering.',
    mechanismTitle: 'STREAMING BFF',
    mechanismText: 'NestJS, Express, and Next.js adapters bridging gRPC-Web streams with compositor-only React UI transitions.',
    progressStart: 0.57,
    progressEnd: 0.64,
    progressStop: 0.6,
    bladeId: 'nodejs',
    leaders: [
      { id: '53d', code: '5.3D', label: 'Clamp & Amber Index', detail: 'React / Next.js · demand-driven WebGL' },
      { id: '53c', code: '5.3C', label: 'Thermal Pipe Array', detail: 'Static TS contracts · runtime validation', highlight: true },
      { id: '53b', code: '5.3B', label: 'Dual-Ring Event Die', detail: 'Non-blocking I/O · gRPC-Web streaming' },
      { id: '53a', code: '5.3A', label: '16-Pin Rail Sled', detail: 'NestJS & Express BFF adapters' }
    ]
  },
  {
    index: 9,
    code: '10',
    shortLabel: 'Python MAF',
    tierTag: 'S10 · T5 Blade 04',
    title: 'Auditable Multi-Agent Workflows (Python & MAF)',
    subtitle: 'T5 · Blade 04 · Python · MAF · MCP · A2A · Guardrails',
    body: 'Wrapping stochastic LLM inference inside deterministic orchestration shells with Python, Microsoft Agent Framework, and MCP. Explicit DAG state transitions, typed output contracts, persisted human-in-the-loop checkpoints, and cost- or capability-tiered model routing keep autonomous flows controllable—bounded by token budgets, PII masking, prompt-injection guards, and sandboxed tool calls.',
    invariantTitle: 'DETERMINISTIC SHELL',
    invariantText: 'Every autonomous workflow runs over explicit DAG transitions, persisted checkpoints, token caps, and sandboxed tool boundaries.',
    mechanismTitle: 'AGENT INTEROP',
    mechanismText: 'Python and Microsoft Agent Framework orchestrators speaking MCP/A2A with cost-tiered routing and PII/injection guardrails.',
    progressStart: 0.64,
    progressEnd: 0.71,
    progressStop: 0.675,
    bladeId: 'ai',
    leaders: [
      { id: '54d', code: '5.4D', label: 'Clamp & Amber Index', detail: 'PII masking · injection guardrails' },
      { id: '54c', code: '5.4C', label: 'Thermal Pipe Array', detail: 'Cost/capability routing · token budgets', highlight: true },
      { id: '54b', code: '5.4B', label: 'Agentic Tensor Die', detail: 'Deterministic DAG state · persisted checkpoints' },
      { id: '54a', code: '5.4A', label: '16-Pin Rail Sled', detail: 'MCP / A2A / AG-UI tool gateways' }
    ]
  },
  {
    index: 10,
    code: '11',
    shortLabel: 'Hybrid RAG',
    tierTag: 'S11 · T6 Grounding Matrix',
    title: 'Hybrid Vector + Knowledge-Graph Grounding',
    subtitle: 'T6 · Qdrant · Memgraph · Reciprocal Rank Fusion · Pre-Retrieval ACL',
    body: 'Combining dense semantic vector search with multi-hop entity-graph traversal via Reciprocal Rank Fusion captures both conceptual similarity and structural relationships. Mandatory caller-scope and tenant ACL predicates execute pre-retrieval at the index and graph layers—never post-generation—guaranteeing unauthorized records never enter the synthesis context window.',
    invariantTitle: 'PRE-RETRIEVAL ACL',
    invariantText: 'Tenant and caller access predicates filter candidates inside vector and graph queries before context assembly.',
    mechanismTitle: 'FUSION PIPELINE',
    mechanismText: 'Qdrant semantic recall merged with multi-hop Memgraph Cypher traversals via Reciprocal Rank Fusion scoring.',
    progressStart: 0.71,
    progressEnd: 0.78,
    progressStop: 0.75,
    leaders: [
      { id: 't61', code: 'T6.1', label: 'Semantic Vector Slab', detail: 'Dense embeddings · Qdrant retrieval', highlight: true },
      { id: 't62', code: 'T6.2', label: 'Entity Graph Slab', detail: 'Multi-hop Memgraph traversal · RRF merge' },
      { id: 't63', code: 'T6.3', label: 'Policy Filter Slab', detail: 'Pre-retrieval tenant & caller ACL' }
    ]
  },
  {
    index: 11,
    code: '12',
    shortLabel: 'Features',
    tierTag: 'S12 · T7A Feature Cartridges',
    title: 'Isolated Feature Units & Live Control-Plane Policy',
    subtitle: 'T7A · Compilation Units · Contract Rails · Zero-Redeploy Policy',
    body: 'Each capability ships as an independent project coupled strictly to SDK and public contract assemblies—never module internals—with isolated schemas when custom state is needed, enabling parallel delivery and per-tenant activation. Meanwhile, audit logging, rate limits, and feature toggles bind minimal code markers to live administrative control planes that apply without redeploys.',
    invariantTitle: 'UNIT AUTONOMY',
    invariantText: 'Features compile as standalone projects referencing SDK and public contracts only, eliminating cross-module coupling.',
    mechanismTitle: 'LIVE GOVERNANCE',
    mechanismText: 'Zero-argument code markers synced to admin control planes for live per-tenant rollouts, audit policies, and rate limits.',
    progressStart: 0.78,
    progressEnd: 0.85,
    progressStop: 0.825,
    leaders: [
      { id: 't7a1', code: 'T7A.1', label: '6 Feature Cartridges', detail: 'SDK + Contracts only · per-tenant assignment', highlight: true },
      { id: 't7a2', code: 'T7A.2', label: 'Live Policy Vernier', detail: 'Zero-redeploy audit, rate-limit & rollout flags' }
    ]
  },
  {
    index: 12,
    code: '13',
    shortLabel: 'X-Ray Ops',
    tierTag: 'S13 · T7B X-Ray Canopy',
    title: 'CI Architecture Gates & Full-Stack Observability',
    subtitle: 'T7B · GitHub Actions · Docker · AWS · Kubernetes · OpenTelemetry',
    body: 'Architectural invariants survive team scale only when machines enforce them. Deterministic GitHub Actions gates verify layer dependency rules, Protobuf contract compatibility, and additive migration safety before Docker artifacts roll out across AWS and Kubernetes. In production, end-to-end OpenTelemetry traces correlate spans across edge nodes, broker hops, and persistence engines for rapid root-cause isolation.',
    invariantTitle: 'AUTOMATED GATES',
    invariantText: 'Every merge passes automated layer, contract, schema, and privacy gates before container artifacts reach Kubernetes.',
    mechanismTitle: 'DISTRIBUTED TRACING',
    mechanismText: 'OpenTelemetry spans and APM alerts correlating edge, broker, and database hops cut incident load by 60%+.',
    progressStart: 0.85,
    progressEnd: 0.93,
    progressStop: 0.9,
    leaders: [
      { id: 't7b1', code: 'T7B.1', label: 'CNC X-Ray Canopy', detail: '16% cutaway · full 7-tier trace inspection', highlight: true },
      { id: 't7b2', code: 'T7B.2', label: '28 Thermal Louvers', detail: 'CI fitness gates · AWS / K8s · OpenTelemetry' }
    ]
  },
  {
    index: 13,
    code: '14',
    shortLabel: 'Monolith',
    tierTag: 'S14 · Candidate Profile',
    title: 'Ready to Contribute to Your Engineering Team',
    subtitle: 'Candidate for Senior / Lead Backend & Distributed Systems Roles · Ho Chi Minh City',
    body: 'I am a hands-on Senior Software Engineer looking to join an engineering team tackling complex distributed backend, high-throughput telemetry, or applied AI platform challenges. Built on 8+ years of production delivery across Blogic Systems, Vietmap, and FPT Software—paste your Job Description to generate a tailored two-page PDF CV for your opening, ask the assistant about my hands-on implementation work, or contact me directly for interviews.',
    invariantTitle: 'ROLE FIT & CONTRIBUTION',
    invariantText: 'Senior / Lead Backend, Distributed Systems, or Applied AI Platform Engineer (.NET, Golang, Node.js, Python, K8s/AWS).',
    mechanismTitle: 'PRODUCTION TRACK RECORD',
    mechanismText: '8+ years shipping multi-tenant cloud platforms (2,000+ nodes), 100K-device IoT telemetry, and self-hosted AI workflows.',
    progressStart: 0.93,
    progressEnd: 1.0,
    progressStop: 0.975,
    leaders: [
      { id: 't1t7', code: 'T1–T7', label: 'Sealed Architecture Stack', detail: '4 cam-locks · 7 verified production tiers', highlight: true }
    ]
  }
];

export const CONVERSATION_SUGGESTIONS: string[] = [
  'Summarize distributed architecture principles',
  'Polyglot .NET, Go, Node.js & Python roles?',
  'Multi-agent AI & Hybrid RAG grounding?'
];

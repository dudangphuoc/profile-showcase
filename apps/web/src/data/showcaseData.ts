import type { SessionSpec } from '../types/SessionSpec';

export const SESSIONS: SessionSpec[] = [
  {
    index: 0,
    code: '01',
    shortLabel: 'Rack Overview',
    layerTag: '01 · U42–U41 · RACK OVERVIEW',
    title: 'Distributed Systems & Applied AI Engineering',
    subtitle: 'Vu Vo Hoang · Ho Chi Minh City, Vietnam · Senior Software Engineer (8+ Years)',
    body: 'Senior Software Engineer with 8+ years designing high-scale distributed backend platforms, multi-tenant cloud systems, real-time IoT pipelines, and auditable multi-agent AI workflows. Proven production delivery spanning 2,000+ merchant deployments, 100K connected IoT endpoints, ~10K messages/sec under 5-second end-to-end latency, and 80%+ faster digital onboarding.',
    invariantTitle: 'PRODUCTION SCALE',
    invariantText: '2,000+ merchants · 100K IoT devices · ~10K msg/s · <5s E2E telemetry · 80%+ faster onboarding.',
    mechanismTitle: 'CORE STACK',
    mechanismText: '.NET / C# (8+ yrs), Golang (2 yrs), Node.js / TS (2 yrs), Python, MAF, Qdrant, Memgraph, AWS & Kubernetes.',
    progressStart: 0.0,
    progressEnd: 0.0625,
    progressStop: 0.0,
    leaders: [
      { id: 'l01', code: '01', label: 'System Overview', detail: '8+ yrs · 2,000+ merchants · 100K devices', highlight: true },
      { id: 'l04', code: '04', label: 'Golang & gRPC', detail: 'Gin · Fiber · Echo · Protobuf RPC' },
      { id: 'l06', code: '06', label: 'Multi-Tenant Data', detail: 'DB-per-tenant · signed-JWT scoping' },
      { id: 'l08', code: '08', label: 'Resumable Migrations', detail: 'Append-only DDL · batch checkpoints' },
      { id: 'l09', code: '09', label: 'IoT Binary Ingestion', detail: 'JT808 · 100K endpoints · ~10K msg/s' },
      { id: 'l12', code: '12', label: 'Hybrid RAG & Safety', detail: 'Qdrant + Memgraph · pre-retrieval ACL' },
      { id: 'l15', code: '15', label: 'Cloud, Mesh & SRE', detail: 'AWS · K8s · OpenTelemetry · 60%+ less toil' }
    ]
  },
  {
    index: 1,
    code: '02',
    shortLabel: 'API Gateway & Core',
    layerTag: '02 · U40–U39 · API GATEWAY & CLEAN CORE',
    title: 'Pure Domain Boundaries & CQRS Discipline',
    subtitle: 'I/O-Free Domain Core · Thin Minimal APIs · Sealed CQRS Handlers',
    body: 'Enforcing strict dependency inversion so core domain logic remains completely I/O-free and isolated from transport or storage infrastructure. Thin Minimal API endpoints declare explicit authorization policies and dispatch sealed commands and queries to single-responsibility handlers, verified continuously by compile-time dependency rules and automated architecture gates.',
    invariantTitle: 'ARCHITECTURE INVARIANT',
    invariantText: 'Domain models never depend on infrastructure; endpoints stay thin and enforce explicit route authorization.',
    mechanismTitle: 'ENFORCEMENT GATES',
    mechanismText: 'Sealed CQRS handlers, compile-time dependency checks, automated schema validation, and disciplined peer reviews.',
    progressStart: 0.0625,
    progressEnd: 0.125,
    progressStop: 0.0844,
    leaders: [
      { id: 'l02a', code: '02.1', label: 'Pure Domain Core', detail: 'Zero infrastructure I/O in domain models', highlight: true },
      { id: 'l02b', code: '02.2', label: 'Thin Minimal APIs', detail: 'Explicit authz · sealed CQRS dispatch' }
    ]
  },
  {
    index: 2,
    code: '03',
    shortLabel: '.NET Compute Blades',
    layerTag: '03 · U38–U36 · .NET COMPUTE BLADES',
    title: 'High-Throughput .NET & C# Systems',
    subtitle: '8+ Years · C# · ASP.NET Core · EF Core · External .sql · Native AOT',
    body: 'Eight-plus years building mission-critical backend platforms across .NET and ASP.NET Core. Separating read-only query sessions from transactional write sessions in EF Core eliminates lock contention, while externalized .sql query files, source-generated JSON serialization, and reflection-free execution paths keep services deterministic and Native AOT ready.',
    invariantTitle: 'SESSION SEPARATION',
    invariantText: 'Read handlers bind to read-only sessions while writes isolate inside explicit ACID transactions with external .sql.',
    mechanismTitle: 'AOT READINESS',
    mechanismText: 'Source-generated JSON contexts, zero runtime reflection, and predictable memory profiles on .NET 10.',
    progressStart: 0.125,
    progressEnd: 0.1875,
    progressStop: 0.1469,
    leaders: [
      { id: 'l03a', code: '03.1', label: 'Read/Write Split', detail: 'Separated EF Core sessions · external .sql', highlight: true },
      { id: 'l03b', code: '03.2', label: 'Reflection-Free Core', detail: 'Source-gen JSON · Native AOT ready' }
    ]
  },
  {
    index: 3,
    code: '04',
    shortLabel: 'Golang & gRPC',
    layerTag: '04 · U35–U33 · GOLANG & GRPC FABRIC',
    title: 'Low-Latency Network & gRPC Services',
    subtitle: '2 Years · Gin · Fiber · Echo · Streaming gRPC · Protobuf',
    body: 'Delivering Go microservices across Gin, Fiber, Echo, and streaming gRPC where connection concurrency and p99 tail latency govern throughput. Bounded worker pools, strict context-deadline propagation, memory-pooled buffers, and schema-strict Protobuf contracts keep network multiplexers lean and resilient under sustained production bursts.',
    invariantTitle: 'CONCURRENCY BOUND',
    invariantText: 'Every worker pool is bounded and wired to context deadlines to prevent leaked goroutines and latency spikes.',
    mechanismTitle: 'RPC MULTIPLEXING',
    mechanismText: 'Streaming gRPC services with versioned Protobuf contracts, Gin/Fiber/Echo ingress, and pooled buffers.',
    progressStart: 0.1875,
    progressEnd: 0.25,
    progressStop: 0.2094,
    leaders: [
      { id: 'l04a', code: '04.1', label: 'Streaming gRPC', detail: 'Strict Protobuf contracts · bounded pools', highlight: true },
      { id: 'l04b', code: '04.2', label: 'Go HTTP & Ingress', detail: 'Gin · Fiber · Echo · context deadlines' }
    ]
  },
  {
    index: 4,
    code: '05',
    shortLabel: 'Node.js & BFF',
    layerTag: '05 · U32–U30 · NODE.JS & FULLSTACK BFF',
    title: 'Type-Safe Fullstack & Demand-Driven UI',
    subtitle: '2 Years · NestJS · Express · TypeScript · React · Next.js',
    body: 'Engineering end-to-end TypeScript applications across NestJS, Express, React, and Next.js with strict boundary validation. Non-blocking BFFs bridge browser clients to backend gRPC-Web streams while interactive WebGL experiences stay demand-driven (frameloop="demand"), consuming zero idle GPU cycles between user interactions.',
    invariantTitle: 'CONTRACT SAFETY',
    invariantText: 'Strict TypeScript contracts paired with runtime boundary checks and zero idle WebGL GPU consumption.',
    mechanismTitle: 'FULLSTACK RUNTIME',
    mechanismText: 'NestJS, Express, and Next.js fullstack services with direct gRPC-Web streaming and compositor-only UI motion.',
    progressStart: 0.25,
    progressEnd: 0.3125,
    progressStop: 0.2719,
    leaders: [
      { id: 'l05a', code: '05.1', label: 'gRPC-Web & BFFs', detail: 'NestJS · Express · Next.js fullstack', highlight: true },
      { id: 'l05b', code: '05.2', label: 'Demand-Driven WebGL', detail: 'React · TypeScript · 0% idle GPU' }
    ]
  },
  {
    index: 5,
    code: '06',
    shortLabel: 'Multi-Tenant Data',
    layerTag: '06 · U29–U27 · DB-PER-TENANT NVME ARRAY',
    title: 'Dedicated Isolation & Fail-Closed Scoping',
    subtitle: '2,000+ Stores · DB-per-Tenant · Signed-JWT Tenant Context',
    body: 'Matching multi-tenant isolation boundaries to operational risk across 2,000+ merchant stores: physically dedicated databases per tenant when independent backups, noisy-neighbor protection, and staged rollouts are mandatory, paired with fail-closed query scoping and row-level predicates on shared catalogs resolved strictly from signed JWT claims.',
    invariantTitle: 'ISOLATION BOUNDARY',
    invariantText: 'Tenant identity binds exclusively from verified signed JWTs—never client parameters—with fail-closed defaults.',
    mechanismTitle: 'FLEET PROVISIONING',
    mechanismText: 'Dedicated DB-per-tenant lifecycle automation covering provisioning, cross-tenant rollouts, backups, and teardown.',
    progressStart: 0.3125,
    progressEnd: 0.375,
    progressStop: 0.3344,
    leaders: [
      { id: 'l06a', code: '06.1', label: 'DB-per-Tenant', detail: '2,000+ stores · independent backups & rollouts', highlight: true },
      { id: 'l06b', code: '06.2', label: 'Fail-Closed Scoping', detail: 'Signed-JWT tenant context on shared catalogs' }
    ]
  },
  {
    index: 6,
    code: '07',
    shortLabel: 'Broker & Outbox',
    layerTag: '07 · U26–U24 · BROKER & OUTBOX SWITCH',
    title: 'Broker-Mediated Messaging & Outbox Sagas',
    subtitle: 'RabbitMQ · Kafka · Protobuf · CAP Transactional Outbox · WorkflowCore',
    body: 'Eliminating brittle synchronous HTTP chains between backend business services by routing all inter-service events and request-reply RPC through durable brokers (RabbitMQ and Kafka) over versioned Protobuf contracts. Transactional outbox commits via CAP and long-running WorkflowCore sagas guarantee atomic persistence and idempotent delivery.',
    invariantTitle: 'DELIVERY CONTRACT',
    invariantText: 'Zero internal business HTTP hops; every inter-service boundary validates against versioned Protobuf contracts.',
    mechanismTitle: 'OUTBOX & SAGAS',
    mechanismText: 'CAP Transactional Outbox with idempotent consumers, broker RPC, and stateful WorkflowCore orchestrations.',
    progressStart: 0.375,
    progressEnd: 0.4375,
    progressStop: 0.3969,
    leaders: [
      { id: 'l07a', code: '07.1', label: 'Durable Broker Bus', detail: 'RabbitMQ · Kafka · Protobuf RPC', highlight: true },
      { id: 'l07b', code: '07.2', label: 'Transactional Outbox', detail: 'CAP outbox · WorkflowCore sagas' }
    ]
  },
  {
    index: 7,
    code: '08',
    shortLabel: 'Migrations & S3',
    layerTag: '08 · U23–U21 · RESUMABLE MIGRATIONS & S3',
    title: 'Append-Only Schemas & Checkpointed Cutovers',
    subtitle: 'Centralized DDL · Dry-Run & Per-Batch Checkpoints · MinIO/S3 Backups',
    body: 'Keeping 2,000+ live merchant databases stable through legacy SQL Server POS transitions using centralized append-only schema scripts and resumable migration runners. Every cutover supports dry-run verification, per-batch checkpoint resumption, automated MinIO/S3 backup snapshots, and deterministic rollback playbooks without merchant downtime.',
    invariantTitle: 'ADDITIVE SAFETY',
    invariantText: 'Schema migrations are centralized and strictly append-only so rolling fleet versions stay backward compatible.',
    mechanismTitle: 'RESUMABLE RUNNER',
    mechanismText: 'Dry-run validation, per-batch SQL Server POS checkpoints, automated MinIO/S3 backups, and safe rollback playbooks.',
    progressStart: 0.4375,
    progressEnd: 0.5,
    progressStop: 0.4594,
    leaders: [
      { id: 'l08a', code: '08.1', label: 'Append-Only DDL', detail: 'Centralized scripts · cross-tenant rollouts', highlight: true },
      { id: 'l08b', code: '08.2', label: 'Checkpointed Cutover', detail: 'Dry-run · per-batch resume · MinIO/S3 backups' }
    ]
  },
  {
    index: 8,
    code: '09',
    shortLabel: 'IoT JT808 Ingest',
    layerTag: '09 · U20–U18 · IOT JT808 CONCENTRATOR',
    title: 'High-Concurrency JT808 Telemetry Pipelines',
    subtitle: 'Vietmap · 100K Endpoints · ~50K Active Vehicles · ~10K msg/s · <5s E2E',
    body: 'Engineered real-time IoT and GPS ingestion at Vietmap handling 100K registered endpoints and ~50K concurrently active vehicles reporting every 5 seconds (~10K messages/sec). Raw binary and hex JT808 frames decode into structured telemetry through resilient .NET Core microservices sustaining 99% uptime and under 5-second end-to-end delivery.',
    invariantTitle: 'LATENCY & UPTIME SLO',
    invariantText: 'Sustain ~10K messages/sec across 100K devices with under 5-second end-to-end updates at 99% uptime.',
    mechanismTitle: 'BINARY DECODING',
    mechanismText: 'Raw binary/hex JT808 framing, bounded ingestion queues, and resilient .NET Core microservice consumers.',
    progressStart: 0.5,
    progressEnd: 0.5625,
    progressStop: 0.5219,
    leaders: [
      { id: 'l09a', code: '09.1', label: 'JT808 Binary Decoder', detail: '100K endpoints · ~50K concurrent vehicles', highlight: true },
      { id: 'l09b', code: '09.2', label: 'Real-Time Pipeline', detail: '~10K msg/s · <5s E2E · 99% uptime' }
    ]
  },
  {
    index: 9,
    code: '10',
    shortLabel: 'Polyglot Storage',
    layerTag: '10 · U17–U15 · POLYGLOT STORAGE ENGINE',
    title: 'Workload-Matched Relational, Cache & Time-Series',
    subtitle: 'SQL Server · PostgreSQL · Redis · ClickHouse · MongoDB / NoSQL',
    body: 'Selecting storage engines by exact access pattern instead of forcing one database onto every workload: SQL Server and PostgreSQL for transactional ACID ledgers, Redis for hot state and distributed locks, ClickHouse for append-heavy columnar analytics, and MongoDB/NoSQL for high-velocity spatial and time-series telemetry reports with near-zero delay.',
    invariantTitle: 'ENGINE FIT',
    invariantText: 'Each workload binds to the optimal persistence engine—OLTP ACID, hot cache, columnar rollup, or spatial NoSQL.',
    mechanismTitle: 'STORAGE TOPOLOGY',
    mechanismText: 'SQL Server, PostgreSQL, Redis, ClickHouse, and MongoDB coordinated across transactional and analytical reads.',
    progressStart: 0.5625,
    progressEnd: 0.625,
    progressStop: 0.5844,
    leaders: [
      { id: 'l10a', code: '10.1', label: 'Relational ACID', detail: 'SQL Server · PostgreSQL · hot Redis cache', highlight: true },
      { id: 'l10b', code: '10.2', label: 'Telemetry Stores', detail: 'ClickHouse columnar · MongoDB spatial data' }
    ]
  },
  {
    index: 10,
    code: '11',
    shortLabel: 'AI Orchestrator',
    layerTag: '11 · U14–U12 · AI AGENT ORCHESTRATOR',
    title: 'Self-Hosted MAF & Deterministic DAG Agents',
    subtitle: 'Microsoft Agent Framework · Python · Cost Routing · MCP · A2A',
    body: 'Embedded a self-hosted multi-agent AI runtime powered by Microsoft Agent Framework (MAF) and Python with an explicit LLM DAG planner. Cost- and capability-tiered model routing, PostgreSQL human-in-the-loop checkpoints, and MCP/A2A/AG-UI protocol adapters keep autonomous workflows—such as AI menu generation from photos and PDFs—auditable and controllable.',
    invariantTitle: 'DETERMINISTIC SHELL',
    invariantText: 'Autonomous agent runs execute inside explicit DAG transitions with persisted PostgreSQL checkpoints and token budgets.',
    mechanismTitle: 'INTEROPERABLE RUNTIME',
    mechanismText: 'Self-hosted MAF workflows, cost/capability model routing, and MCP/A2A/AG-UI tool interoperability.',
    progressStart: 0.625,
    progressEnd: 0.6875,
    progressStop: 0.6469,
    leaders: [
      { id: 'l11a', code: '11.1', label: 'MAF DAG Planner', detail: 'Cost/capability routing · PostgreSQL checkpoints', highlight: true },
      { id: 'l11b', code: '11.2', label: 'Protocol Interop', detail: 'MCP · A2A · AG-UI · photo/PDF AI workflows' }
    ]
  },
  {
    index: 11,
    code: '12',
    shortLabel: 'Hybrid RAG & ACL',
    layerTag: '12 · U11–U10 · HYBRID RAG & GUARDRAILS',
    title: 'Vector + Graph Grounding & Guardrails',
    subtitle: 'Qdrant · Memgraph · Pre-Retrieval ACL · PII & Injection Guards',
    body: 'Combining dense Qdrant vector search with multi-hop Memgraph knowledge-graph traversal captures both semantic recall and structural entity links. Mandatory caller and tenant ACL filters execute pre-retrieval inside the index and graph layers—paired with PII redaction and prompt-injection guardrails so unauthorized data never enters synthesis.',
    invariantTitle: 'PRE-RETRIEVAL ACL',
    invariantText: 'Tenant and caller access filters execute inside Qdrant and Memgraph before any context reaches the model.',
    mechanismTitle: 'SAFETY LAYER',
    mechanismText: 'Hybrid vector-graph retrieval merged with PII masking, prompt-injection guards, and grounded citations.',
    progressStart: 0.6875,
    progressEnd: 0.75,
    progressStop: 0.7094,
    leaders: [
      { id: 'l12a', code: '12.1', label: 'Qdrant + Memgraph', detail: 'Hybrid semantic vector & entity-graph retrieval', highlight: true },
      { id: 'l12b', code: '12.2', label: 'Guardrail Boundary', detail: 'Pre-retrieval ACL · PII & injection defenses' }
    ]
  },
  {
    index: 12,
    code: '13',
    shortLabel: 'Cloud POS Ledger',
    layerTag: '13 · U09–U08 · CLOUD POS APPLIANCE',
    title: 'Cloud POS & High-Volume Tax Compliance Ledger',
    subtitle: 'Blogic Systems · 2,000+ Merchants · SignalR · ~500 Orders/Sec',
    body: 'Owned end-to-end architecture and production operations for a multi-system F&B POS ecosystem at Blogic Systems serving 2,000+ merchants. Hierarchical Store > Tenant > Platform configuration requires zero DB migrations per option across menu, orders, staff, and receipts, paired with SignalR real-time sync and an NDJSON sales-tax ledger sustaining ~500 orders/sec across 2 pods.',
    invariantTitle: 'ZERO-MIGRATION CONFIG',
    invariantText: 'Hierarchical Store > Tenant > Platform settings roll out new options without schema changes across 2,000+ stores.',
    mechanismTitle: 'TAX LEDGER STREAM',
    mechanismText: 'Batched NDJSON ingestion (~500 orders/sec across 2 pods) with reference deduplication and per-merchant OAuth2/JWT.',
    progressStart: 0.75,
    progressEnd: 0.8125,
    progressStop: 0.7719,
    leaders: [
      { id: 'l13a', code: '13.1', label: 'Configurable POS', detail: '2,000+ merchants · Store > Tenant > Platform', highlight: true },
      { id: 'l13b', code: '13.2', label: 'Tax Compliance Ledger', detail: '~500 orders/sec · dedup · SignalR sync' }
    ]
  },
  {
    index: 13,
    code: '14',
    shortLabel: 'OCR & Boarding',
    layerTag: '14 · U07–U06 · DOCUMENT OCR & BOARDING',
    title: 'Automated Onboarding, Dual OCR & RBAC Servicing',
    subtitle: '80%+ Faster Onboarding · Claude & Google Vision · DocuSign · QuestPDF',
    body: 'Cut merchant onboarding time by 80%+ on .NET 10 covering applications, quotes, recurring invoicing, support, residual imports (ClosedXML), and payment processor boarding. Integrated dual OCR (Claude Vision primary, Google Cloud Vision fallback) for driver licenses and voided checks, processor-ready PDFs (QuestPDF/PuppeteerSharp), DocuSign e-signature, and auditable custom-role RBAC.',
    invariantTitle: 'BOARDING VELOCITY',
    invariantText: 'Automated OCR, PDF generation, and DocuSign cut end-to-end merchant boarding turnaround by 80%+.',
    mechanismTitle: 'AUDITABLE SERVICING',
    mechanismText: 'Dual OCR fallback, ClosedXML residual imports, granular RBAC with impersonation audit logs, and multi-channel alerts.',
    progressStart: 0.8125,
    progressEnd: 0.875,
    progressStop: 0.8344,
    leaders: [
      { id: 'l14a', code: '14.1', label: 'Dual OCR & Boarding', detail: 'Claude + Google Vision · QuestPDF · DocuSign', highlight: true },
      { id: 'l14b', code: '14.2', label: 'Granular RBAC', detail: 'ClosedXML residuals · scoped visibility & audits' }
    ]
  },
  {
    index: 14,
    code: '15',
    shortLabel: 'Mesh, Cloud & SRE',
    layerTag: '15 · U05–U03 · PRIVATE MESH & SRE',
    title: 'AWS, Kubernetes, Private Mesh & Observability',
    subtitle: 'AWS · Kubernetes · Private Mesh (2,000+ Nodes) · OpenTelemetry',
    body: 'Engineered cloud-native infrastructure on AWS and Kubernetes with automated GitHub Actions CI/CD delivering sub-minute verified deployments and a self-hosted private mesh linking 2,000+ merchant installations. End-to-end OpenTelemetry distributed tracing, APM instrumentation, and alert automation reduced operational and incident-handling toil by 60%+.',
    invariantTitle: 'OPERATIONAL LEVERAGE',
    invariantText: 'APM, distributed tracing, and automated incident workflows cut operational and triage workload by 60%+.',
    mechanismTitle: 'FLEET CONNECTIVITY',
    mechanismText: 'AWS & Kubernetes clusters, self-hosted private mesh across 2,000+ sites, and sub-minute CI/CD quality gates.',
    progressStart: 0.875,
    progressEnd: 0.9375,
    progressStop: 0.8969,
    leaders: [
      { id: 'l15a', code: '15.1', label: 'AWS, K8s & Mesh', detail: '2,000+ merchant deployments · sub-minute CI/CD', highlight: true },
      { id: 'l15b', code: '15.2', label: 'OpenTelemetry SRE', detail: 'Distributed tracing · 60%+ less incident toil' }
    ]
  },
  {
    index: 15,
    code: '16',
    shortLabel: 'Career & Contact',
    layerTag: '16 · U02–U01 · CAREER & DIRECT CONNECT',
    title: 'Ready to Contribute to Your Engineering Team',
    subtitle: 'Senior / Lead Backend, Distributed Systems & Applied AI · Ho Chi Minh City',
    body: 'Hands-on Senior Software Engineer with 8+ years across Blogic Systems (Aug 2025–Present), Vietmap (Aug 2022–Jun 2025), FPT Software (Aug 2021–Aug 2022), and earlier enterprise .NET roles (2018–Jul 2021), educated at Mekong Delta Aptech (ACCP). Paste a Job Description to download a clean 2-page PDF CV, ask the AI assistant about my production work, or reach out directly.',
    invariantTitle: 'CAREER TIMELINE',
    invariantText: 'Blogic Systems (2025–Present) · Vietmap (2022–2025) · FPT Software (2021–2022) · Earlier .NET (2018–2021) · Mekong Delta Aptech (ACCP).',
    mechanismTitle: 'TARGET ROLES',
    mechanismText: 'Senior / Staff / Lead Backend, Distributed Systems, or Applied AI Platform Engineer (.NET, Go, Node.js, Python, K8s/AWS).',
    progressStart: 0.9375,
    progressEnd: 1.0,
    progressStop: 0.98,
    leaders: [
      { id: 'l16a', code: '16.1', label: 'Verified Track Record', detail: 'Blogic · Vietmap · FPT Software · Aptech ACCP', highlight: true },
      { id: 'l16b', code: '16.2', label: 'Direct Actions', detail: 'Ask AI · Request 2-page A4 CV · direct email' }
    ]
  }
];

export const CONVERSATION_SUGGESTIONS: string[] = [
  'Summarize distributed architecture experience',
  'Polyglot .NET, Go, Node.js & Python background?',
  'Multi-agent AI & Hybrid RAG production work?'
];

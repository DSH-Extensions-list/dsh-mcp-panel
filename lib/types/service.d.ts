/**
 * The console's host service: assembles the MCP snapshot and serves it under
 * the `mcpPanel` Typert Remote namespace (`mcpPanel/status`), plus the three
 * console actions — `previewPatch` (render a CRUD operation),
 * `writePatch` (approval-gated append to the profile patch layer, with
 * automatic backup), and `callTool` (a tool trial through the OFFICIAL
 * `ctx.tools.execute` pipeline) — and the panel probe action.
 *
 * Data sources, all read-only:
 * - `ctx.loader` — mcp-client rows (raw config, effective disabled, fiber phase).
 * - `ctx.tools.getAll()` / `ctx.tools.execute()` — registered `mcp__*` tools
 *   and the official execution pipeline (permission + approval + guards).
 * - the shipped upstream `mcp/status` seam — observed via {@link observe}.
 * - `ctx.jobs` — unowned `mcp-probe` background jobs (panel-only results).
 * - `ctx.approval` / `ctx.agents` — feature-detected approval routing.
 *
 * Connection status is reported honestly: without upstream observations the
 * view reads `unknown` with `statusSource: 'derived'`; the panel never infers
 * a connection state from tool-registry presence.
 *
 * Writes are APPEND-ONLY and never touch any file before the approval gate
 * passes; every write first copies the current patch layer to a timestamped
 * backup (see `src/write.ts`).
 *
 * @module dsh-mcp-panel/service
 */
import type { Context } from '@deepseek-ai/cordis';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { type ResolvedPatchOp } from './patch.js';
import { type ProbeTarget } from './probe.js';
import type { McpServerStatus } from './upstream.js';
import type { McpCatalogEntryView, McpPanelSnapshot, McpTrialResultWire, PatchPreview, PatchWriteResult, ProbeStarted } from './wire.js';
declare module '@deepseek-ai/cordis' {
    interface Context {
        /** MCP management console snapshot + actions service (this package). */
        mcpPanel: McpPanelService;
    }
}
/** Structured audit record emitted immediately before a profile fragment lands. */
export interface ProfileWriteAudit {
    /** Stable event tag for host log filters. */
    readonly event: 'mcp-panel.profile-write';
    /** ISO timestamp of the append attempt. */
    readonly at: string;
    /** Absolute target patch layer. */
    readonly file: string;
    /** Absolute pre-write backup. */
    readonly backupPath: string;
    /** Operation kind (`add` / `edit` / `disable` / `enable`). */
    readonly op: ResolvedPatchOp['kind'];
    /** Target loader entry id. */
    readonly entryId: string;
    /** Which consent path authorized this write. */
    readonly approvalPath: PatchWriteResult['approvalPath'];
    /** Audit-safe id of the redeemed preview token (never the bearer value). */
    readonly tokenId: string;
    /** Session id supplied by the caller, or null. */
    readonly sessionId: string | null;
}
/** Service-level runtime settings; the plugin passes its resolved config in. */
export interface McpPanelServiceConfig {
    /** Per-probe timeout in milliseconds. */
    probeTimeoutMs: number;
    /** Cap on probe records shown in the panel. */
    maxProbes: number;
    /** Suggested panel refresh interval in ms (0 = on demand). */
    refreshIntervalMs: number;
    /** Whether the passive probe loop runs. */
    passiveProbeEnabled: boolean;
    /** Passive probe interval in milliseconds. */
    passiveProbeIntervalMs: number;
    /** Whether the tool trial console is enabled. */
    trialEnabled: boolean;
    /** Panel-side deadline for one trial tool call. */
    trialTimeoutMs: number;
    /** Cap on the trial result payload in chars. */
    trialMaxResultChars: number;
    /** Whether profile-patch writes are allowed at all. */
    writeEnabled: boolean;
    /** Whether unattended (no running agent) settings-page writes are allowed. */
    allowUnattendedWrites: boolean;
    /** Whether each write is verified against the loader's re-applied state before success. */
    writeVerifyEnabled: boolean;
    /** Polling budget for write verification in ms. */
    writeVerifyTimeoutMs: number;
    /** Number of patch backups retained per write. */
    backupCount: number;
    /** Merged recommended MCP server directory (built-in + user overlay). */
    catalog: readonly McpCatalogEntryView[];
}
/** MCP management console service, exported over the `mcpPanel` Remote namespace. */
export declare class McpPanelService extends TypertRemoteService {
    private readonly config;
    static inject: string[];
    /** Latest upstream payload per server namespace. */
    private readonly statuses;
    /** Cumulative reconnect attempts observed per server namespace. */
    private readonly reconnects;
    /**
     * Highest `attempt` already counted per server, so re-observing the same
     * payload (HMR remount, event + query seed of one transition) never double
     * counts a reconnect.
     */
    private readonly countedAttempts;
    /** Epoch ms of the latest upstream event receipt per server namespace. */
    private readonly observedAt;
    /** Latest passive-probe reachability per server namespace. */
    private readonly probeStates;
    /** The trial caller with this instance's own callId sequence. */
    private readonly trialCaller;
    /** Preview tokens minted by this instance (burned once, five-minute TTL). */
    private readonly writeTokens;
    /** Passive-probe loop guard: one sweep at a time. */
    private passiveRunning;
    /**
     * @param ctx - context carrying the loader and tool registry.
     * @param config - resolved runtime settings; defaults apply for direct construction.
     */
    constructor(ctx: Context, config?: McpPanelServiceConfig);
    /**
     * Record one upstream `mcp/status` payload (event or query-seed). Payloads
     * are validated before storage — they are unvalidated runtime data and a
     * malformed one must never poison the strict wire codec downstream. A
     * `connecting` payload with a strictly increasing attempt counts one
     * reconnect; re-observing the same payload never double counts.
     *
     * @param payload - post-transition status facts.
     */
    observe(payload: McpServerStatus): void;
    /**
     * Assemble the current snapshot. Read-only: touches no configuration file
     * and mutates no registry. Exported on the wire by the `mcpPanel/status`
     * invocation descriptor in `./wire.ts` (registered through the package's
     * `./typert` manifest) — no method decorator, so the built bundle stays
     * plain ESM.
     *
     * @returns the wire snapshot (validated by the strict Typert codec on both faces).
     */
    status(): McpPanelSnapshot;
    /**
     * Start a one-shot connectivity probe of one configured MCP server
     * (streamable-http or stdio) as an UNOWNED background job — panel-only,
     * like the `mcp_probe` tool, but callable from the settings tab. Exported
     * on the wire by the `mcpPanel/probe` invocation descriptor.
     *
     * @param serverName - configured namespace.
     * @returns the started job id and where the result lands.
     */
    probe(serverName: string): ProbeStarted;
    /**
     * Render one CRUD operation as its append-only patch fragment WITHOUT
     * touching any file. Exported by `mcpPanel/previewPatch`; the editor uses
     * it for the copy-to-clipboard path and the confirm review.
     *
     * The returned fragment is display-safe: values preserved from the existing
     * row (`keepEnv`/`keepHeaders`) render as `***`, while the token commits to
     * the RAW fragment the host would append. The token is a two-step integrity
     * ticket, not human proof — authorization happens in {@link writePatch}.
     *
     * @param opJson - JSON of the operation (add / edit / disable / enable).
     * @returns the redacted fragment, target file, operation count, and token.
     */
    previewPatch(opJson: string): PatchPreview;
    /**
     * Append one CRUD operation to the profile patch layer under an explicit
     * consent gate. Order: kill switch → resolve against loader facts → redeem
     * the preview token → APPROVE → backup → audit → append → verify (rollback
     * on failure).
     *
     * The two-step token is NOT consent: `previewPatch` mints it, so any caller
     * that can preview can also obtain one. It burns on first use, expires after
     * five minutes, and binds the write to the exact RAW fragment resolved from
     * the reviewed operation. Actual authorization:
     *
     * - `writeEnabled: false` rejects every write up front (default).
     * - If a running agent is bound to `sessionId`, the write asks through
     *   `ctx.approval.request` — only `allowed-once` proceeds. The caller's
     *   claims are irrelevant; a missing approval seam fails closed.
     * - With no running agent (settings-page writes happen outside a turn),
     *   `allowUnattendedWrites: true` is required. Enabling it trusts every code
     *   path that can reach the same settings page with write authority.
     * - The token is redeemed before the approval prompt and before any file
     *   mutation, so a refused write cannot replay it.
     *
     * @param opJson - JSON of the operation.
     * @param token - one-time token from `previewPatch` for this exact operation.
     * @param sessionId - optional current session for approval routing.
     * @returns the applied write with audit facts.
     */
    writePatch(opJson: string, token: string, sessionId: string | undefined): Promise<PatchWriteResult>;
    /**
     * Decide whether one write may proceed and which path authorized it.
     *
     * @param kind - operation kind (for the approval reason only).
     * @param sessionId - caller-supplied session id (untrusted routing hint).
     * @returns the authorizing path.
     * @throws when no consent channel allows the write.
     */
    private authorizeWrite;
    /** Human text for one token refusal (never echoes the token or its hash). */
    private tokenErrorMessage;
    /**
     * Record one structured audit entry immediately before the fragment lands.
     * A logging failure propagates and aborts the append (fail closed).
     *
     * @param input - write facts (paths, kind, consent path, token id, session).
     */
    private auditProfileWrite;
    /**
     * Run one `mcp__*` tool through the OFFICIAL pipeline
     * (`ctx.tools.execute`): pre-execute permission policy, approval asks,
     * guards, the tool body, and post-execute all apply exactly as for model
     * calls. Exported by `mcpPanel/callTool`; results are panel-only and never
     * enter model context.
     *
     * @param requestJson - JSON of `{ serverName, toolName, argsJson }`.
     * @param sessionId - optional current session for approval routing.
     * @returns the capped trial result.
     */
    callTool(requestJson: string, sessionId: string | undefined): Promise<McpTrialResultWire>;
    /**
     * Export every configured MCP server as a versioned JSON document (backup or
     * share). A row whose config carries a `!!js` expression (not plain JSON)
     * exports as `{ config: null, reason }` — the expression is never evaluated.
     * @returns the pretty-printed JSON export.
     */
    exportConfigs(): string;
    /**
     * Parse an MCP config export into per-server append-only `add` patch
     * fragments WITHOUT touching any file. The client reviews the fragments and
     * confirms a write through the existing `writePatch` gate.
     * @param json - the export JSON text (untrusted).
     * @returns `{ entryId, fragment }` per imported server, in document order.
     */
    importPreview(json: string): Array<{
        entryId: string;
        fragment: string;
    }>;
    /** Resolve one wire op against the live loader facts. */
    private resolveOp;
    /** Render validation issues as one actionable error. */
    private issueError;
    /** The loader row for one entry id, or undefined when absent or foreign. */
    private entryOf;
    /**
     * Verify that the loader actually re-applied an appended patch operation.
     * The web profile hot-reloads `cordis.patch.yml` edits, so a valid override
     * becomes observable on the live entry within the budget; anything else
     * (a skipped patch, a row inserted by a later-composed layer such as
     * `$DSH_HOME/cordis.patch.yml`, or a name mismatch) leaves the loader
     * unchanged and must not read as success.
     *
     * @param op - the operation that was appended.
     * @param budgetMs - polling budget; the loop checks every 250 ms.
     */
    private verifyWrite;
    /** Whether the loader currently reflects the intent of one applied op. */
    private writeVerified;
    /** One passive-probe sweep over every configured MCP server (both transports). */
    private runPassiveProbes;
    /**
     * Resolve one configured server's probe spec. Credentials stay inside the
     * returned value and are used for the probe only — they never reach a
     * snapshot, a log, or a display. Streamable-http rows yield their raw
     * endpoint + configured headers; stdio rows yield the launch spec
     * (`command`/`args`, explicit `env` merged after the scrub, optional
     * `cwd`) that the probe spawns.
     *
     * @param serverName - configured namespace.
     * @returns the transport-tagged probe spec, or `undefined` when the server
     *   is not a configured MCP row of either transport.
     */
    probeSpec(serverName: string): ProbeTarget | undefined;
    /**
     * Resolve one server's raw endpoint for the streamable-http probe path.
     * Credentials stay inside this return value and are used for the request
     * only — they never reach a snapshot, a log, or a display.
     *
     * @param serverName - configured namespace.
     * @returns the raw URL + configured headers, or `undefined` when the server
     *   is not a configured streamable-http row.
     */
    rawEndpoint(serverName: string): {
        url: string;
        headers: Record<string, string>;
    } | undefined;
    /** Unowned `mcp-probe` background jobs, newest first, sanitized for display. */
    private probeViews;
    /** Absolute path of the profile patch layer the console writes, or null. */
    private patchFile;
}
export default McpPanelService;
//# sourceMappingURL=service.d.ts.map
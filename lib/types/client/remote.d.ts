/**
 * The client-side Remote face of the `mcpPanel` namespace: the hand-written
 * `TypertRemoteContribution` mounted through `ctx.remote.$mount`, plus the
 * declaration merging that types `ctx.remote.mcpPanel`. The descriptor list
 * is shared with the host `./typert` manifest (`../wire.ts`), so the two
 * faces can never drift.
 *
 * @module dsh-mcp-panel/client/remote
 */
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol';
import type { McpPanelSnapshot, McpTrialResultWire, PatchPreview, PatchWriteResult, ProbeStarted } from '../wire.js';
declare module '@deepseek-ai/dsh-typert-protocol' {
    interface TypertRemoteNamespace$mcpPanel {
        /** Read the current console snapshot. */
        status: () => Promise<RemoteResult<McpPanelSnapshot>>;
        /** Start a one-shot connectivity probe of one streamable-http server. */
        probe: (serverName: string) => Promise<RemoteResult<ProbeStarted>>;
        /** Render one CRUD operation as its patch fragment (no write). */
        previewPatch: (opJson: string) => Promise<RemoteResult<PatchPreview>>;
        /** Token-bound, consent-gated append of one CRUD operation to the profile patch layer. */
        writePatch: (opJson: string, token: string, sessionId?: string) => Promise<RemoteResult<PatchWriteResult>>;
        /** Trial-call one tool through the official pipeline. */
        callTool: (requestJson: string, sessionId?: string) => Promise<RemoteResult<McpTrialResultWire>>;
    }
    interface TypertRemoteMap {
        'mcpPanel/status': () => Promise<RemoteResult<McpPanelSnapshot>>;
        'mcpPanel/probe': (serverName: string) => Promise<RemoteResult<ProbeStarted>>;
        'mcpPanel/previewPatch': (opJson: string) => Promise<RemoteResult<PatchPreview>>;
        'mcpPanel/writePatch': (opJson: string, token: string, sessionId?: string) => Promise<RemoteResult<PatchWriteResult>>;
        'mcpPanel/callTool': (requestJson: string, sessionId?: string) => Promise<RemoteResult<McpTrialResultWire>>;
    }
    interface TypertRemoteNamespaceMap {
        mcpPanel: TypertRemoteNamespace$mcpPanel;
    }
}
/** The client Remote contribution for the `mcpPanel` namespace. */
export declare const MCP_PANEL_REMOTE: Readonly<{
    package: string;
    descriptors: readonly (Readonly<{
        readonly id: 'dsh-mcp-panel#mcpPanel/status';
        readonly service: 'mcpPanel';
        readonly namespace: 'mcpPanel';
        readonly method: 'status';
        readonly invocation: Readonly<{
            kind: "direct";
        }>;
        readonly parameters: readonly never[];
        readonly result: Readonly<{
            readonly mode: 'strict';
            readonly typeSymbol: string;
            readonly schema: import("zod").ZodType;
            readonly create: () => import("zod").ZodType;
        }>;
        readonly sourceLocation: Readonly<{
            file: "src/wire.ts";
            line: 1;
            column: 1;
        }>;
    }> | Readonly<{
        readonly id: 'dsh-mcp-panel#mcpPanel/probe';
        readonly service: 'mcpPanel';
        readonly namespace: 'mcpPanel';
        readonly method: 'probe';
        readonly invocation: Readonly<{
            kind: "direct";
        }>;
        readonly parameters: readonly Readonly<{
            name: string;
            wire: string;
            source: "json";
            codec: {
                readonly mode: 'strict';
                readonly typeSymbol: string;
                readonly schema: import("zod").ZodType;
                readonly create: () => import("zod").ZodType;
            };
        }>[];
        readonly result: {
            readonly mode: 'strict';
            readonly typeSymbol: string;
            readonly schema: import("zod").ZodType;
            readonly create: () => import("zod").ZodType;
        };
        readonly sourceLocation: Readonly<{
            file: "src/wire.ts";
            line: 1;
            column: 1;
        }>;
    }> | Readonly<{
        readonly id: 'dsh-mcp-panel#mcpPanel/previewPatch';
        readonly service: 'mcpPanel';
        readonly namespace: 'mcpPanel';
        readonly method: 'previewPatch';
        readonly invocation: Readonly<{
            kind: "direct";
        }>;
        readonly parameters: readonly Readonly<{
            name: string;
            wire: string;
            source: "json";
            codec: {
                readonly mode: 'strict';
                readonly typeSymbol: string;
                readonly schema: import("zod").ZodType;
                readonly create: () => import("zod").ZodType;
            };
        }>[];
        readonly result: {
            readonly mode: 'strict';
            readonly typeSymbol: string;
            readonly schema: import("zod").ZodType;
            readonly create: () => import("zod").ZodType;
        };
        readonly sourceLocation: Readonly<{
            file: "src/wire.ts";
            line: 1;
            column: 1;
        }>;
    }> | Readonly<{
        readonly id: 'dsh-mcp-panel#mcpPanel/writePatch';
        readonly service: 'mcpPanel';
        readonly namespace: 'mcpPanel';
        readonly method: 'writePatch';
        readonly invocation: Readonly<{
            kind: "direct";
        }>;
        readonly parameters: readonly Readonly<{
            name: string;
            wire: string;
            source: "json";
            codec: {
                readonly mode: 'strict';
                readonly typeSymbol: string;
                readonly schema: import("zod").ZodType;
                readonly create: () => import("zod").ZodType;
            };
        }>[];
        readonly result: {
            readonly mode: 'strict';
            readonly typeSymbol: string;
            readonly schema: import("zod").ZodType;
            readonly create: () => import("zod").ZodType;
        };
        readonly sourceLocation: Readonly<{
            file: "src/wire.ts";
            line: 1;
            column: 1;
        }>;
    }> | Readonly<{
        readonly id: 'dsh-mcp-panel#mcpPanel/callTool';
        readonly service: 'mcpPanel';
        readonly namespace: 'mcpPanel';
        readonly method: 'callTool';
        readonly invocation: Readonly<{
            kind: "direct";
        }>;
        readonly parameters: readonly Readonly<{
            name: string;
            wire: string;
            source: "json";
            codec: {
                readonly mode: 'strict';
                readonly typeSymbol: string;
                readonly schema: import("zod").ZodType;
                readonly create: () => import("zod").ZodType;
            };
        }>[];
        readonly result: {
            readonly mode: 'strict';
            readonly typeSymbol: string;
            readonly schema: import("zod").ZodType;
            readonly create: () => import("zod").ZodType;
        };
        readonly sourceLocation: Readonly<{
            file: "src/wire.ts";
            line: 1;
            column: 1;
        }>;
    }>)[];
}>;
//# sourceMappingURL=remote.d.ts.map
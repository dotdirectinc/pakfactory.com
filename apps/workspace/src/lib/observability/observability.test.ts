import assert from "node:assert/strict";
import { test } from "node:test";
import { parseClientErrorReport, sameOrigin } from "./client-error";
import { devLogApiResponse, isApiDebugEnabled, redactApiBody } from "./dev-api-log";
import { logLine } from "./log";
import { isRequestId, newRequestId, routeTemplate } from "./request-id";

test("request IDs: only the agreed format is accepted", () => {
    assert.equal(isRequestId(newRequestId()), true);
    assert.equal(isRequestId("abc"), false);
    assert.equal(isRequestId("a".repeat(129)), false);
    assert.equal(isRequestId("has space 123"), false);
    assert.equal(isRequestId(undefined), false);
});

test("route templates drop the query and replace IDs", () => {
    assert.equal(routeTemplate("/customer/organizations?q=alice@example.com"), "/customer/organizations");
    assert.equal(routeTemplate("/customer/x/usr_01jabcdefghjkmnpqrstvwxyz0/y"), "/customer/x/{id}/y");
    assert.equal(routeTemplate("/x/3f2504e0-4f89-11d3-9a0c-0305e82c3301"), "/x/{id}");
    assert.equal(routeTemplate("/account/requests/42"), "/account/requests/{id}");
});

test("log lines carry the fixed fields, which callers cannot overwrite", () => {
    const line = JSON.parse(
        logLine("info", { event: "e", requestId: "r", skip: undefined, service: "other" }, { VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_SHA: "0123456789abcdef" }),
    );
    assert.equal(line.service, "customer-workspace");
    assert.equal(line.environment, "preview");
    assert.equal(line.release, "0123456789ab");
    assert.equal(line.level, "info");
    assert.equal(line.event, "e");
    assert.equal("skip" in line, false);
});

test("client error reports keep only validated fields", () => {
    assert.deepEqual(
        parseClientErrorReport({ kind: "unhandled", route: "/account", name: "TypeError", digest: "123abc", message: "alice@example.com", stack: "x" }),
        { kind: "unhandled", route: "/account", name: "TypeError", digest: "123abc" },
    );
    assert.deepEqual(parseClientErrorReport({ kind: "rejection", route: "/x", name: "bad name <script>", digest: "a b" }), {
        kind: "rejection",
        route: "/x",
        name: "unknown",
        digest: null,
    });
    assert.equal(parseClientErrorReport(null), null);
    assert.equal(parseClientErrorReport({ kind: "other", route: "/x" }), null);
    assert.equal(parseClientErrorReport({ kind: "unhandled", route: "https://evil" }), null);
    assert.equal(parseClientErrorReport({ kind: "unhandled", route: "/" + "a".repeat(300) }), null);
});

test("client error reports are accepted from this site only", () => {
    assert.equal(sameOrigin("https://pakfactory-com-workspace.vercel.app", "pakfactory-com-workspace.vercel.app"), true);
    assert.equal(sameOrigin("https://evil.example", "pakfactory-com-workspace.vercel.app"), false);
    assert.equal(sameOrigin(null, "pakfactory-com-workspace.vercel.app"), false);
    assert.equal(sameOrigin("not a url", "x"), false);
});

const DEBUG_ON = { NODE_ENV: "development", WORKSPACE_DEBUG_API: "1" };

test("API debug logging is on only in local development with the flag", () => {
    assert.equal(isApiDebugEnabled(DEBUG_ON), true);
    assert.equal(isApiDebugEnabled({ NODE_ENV: "development" }), false);
    assert.equal(isApiDebugEnabled({ ...DEBUG_ON, WORKSPACE_DEBUG_API: "true" }), false);
    assert.equal(isApiDebugEnabled({ ...DEBUG_ON, NODE_ENV: "production" }), false);
    assert.equal(isApiDebugEnabled({ ...DEBUG_ON, VERCEL_ENV: "production" }), false);
});

test("API debug bodies hide tokens, passwords and codes at any depth", () => {
    assert.deepEqual(
        redactApiBody({
            status: "ACTIVE",
            tokens: { accessToken: "a", idToken: "i", refreshToken: "r", expiresIn: 3600 },
            items: [{ code: "123456", name: "x" }],
            password: "p",
            user: null,
        }),
        {
            status: "ACTIVE",
            tokens: { accessToken: "[REDACTED]", idToken: "[REDACTED]", refreshToken: "[REDACTED]", expiresIn: 3600 },
            items: [{ code: "[REDACTED]", name: "x" }],
            password: "[REDACTED]",
            user: null,
        },
    );
    assert.equal(redactApiBody(undefined), undefined);
});

test("API debug logging prints nothing when off", (t) => {
    const log = t.mock.method(console, "log", () => {});
    devLogApiResponse("GET", "/customer/me", 200, { status: "ACTIVE" }, { NODE_ENV: "development" });
    assert.equal(log.mock.callCount(), 0);
    devLogApiResponse("GET", "/customer/me", 200, { accessToken: "secret-value" }, DEBUG_ON);
    assert.equal(log.mock.callCount(), 1);
    const printed = String(log.mock.calls[0]?.arguments[0]);
    assert.match(printed, /^\[api\] GET \/customer\/me -> 200/);
    assert.equal(printed.includes("secret-value"), false);
});

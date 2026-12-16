import {registerFormProblemsExtension} from "./form-problems";
import {render} from "./render";

declare const htmx: any;

/**
 * The `hono` htmx 4 extension: renders the hono `html` templates in the browser.
 *
 * `/uiroute/*` endpoints return a JSON envelope `{ route, vm }` instead of an
 * HTML fragment. This hook intercepts the response before the swap, runs the
 * matching hono template on `vm`, and replaces `ctx.text` with the produced
 * HTML string so the normal htmx swap proceeds unchanged.
 *
 * `htmx_after_request` is htmx 4's sanctioned place to rewrite the response body
 * before the swap (htmx 2's `transformResponse`). Mutations (`PUT /person/{id}`,
 * `DELETE /delete`) answer no envelope and are left untouched.
 *
 * Errors are never swapped: a 5xx and a problem details response (RFC 9457) show
 * `#error-banner` (index.html) instead. A form's problem details belong to the
 * `form-problems` extension, which shows them at the form's fields.
 */
htmx.registerExtension("hono", {
	init: () => {
		// A 5xx body is an error page, not a fragment: never swap it.
		htmx.config.noSwap = [...htmx.config.noSwap, "5xx"];
	},

	// htmx 4 hard-codes `Accept: text/html`; the `/uiroute/*` endpoints only
	// produce the JSON envelope, so ask for JSON (HTML kept as a fallback so
	// error pages and the HX-Redirect target still negotiate normally).
	htmx_config_request: (_elt: Element, detail: any) => {
		detail.ctx.request.headers["Accept"] = "application/json, text/html;q=0.9";
	},

	htmx_after_request: (elt: Element, detail: any) => {
		const ctx = detail.ctx;
		const status: number = ctx.response?.status ?? 0;
		if (status >= 500) {
			failed(elt, `Server error (${status}). Please try again.`);
			return;
		}
		const contentType: string = ctx.response?.headers?.get?.("content-type") ?? "";
		// htmx 4 swaps a 4xx, so stop it here. Never `return false`: htmx would skip the other extensions' hooks
		// (form-problems' among them) and htmx:response:error. An `hx-status:4xx` attribute on the element would
		// override `ctx.swap`, so forms must not have one.
		if (contentType.includes("application/problem+json")) {
			ctx.swap = "none";
			if (elt instanceof HTMLFormElement) {
				succeeded(elt); // form-problems shows it
			} else {
				failed(elt, `Request failed (${status}). Please try again.`);
			}
			return;
		}
		succeeded(elt);
		if (!contentType.includes("application/json")) return; // mutations → leave alone
		if (!ctx.text) return;
		const envelope = JSON.parse(ctx.text);
		if (typeof envelope?.route !== "string") return; // JSON, but not an envelope → leave alone
		ctx.text = render(envelope.route, envelope.vm); // hono html`…` runs here
	},

	// The server is unreachable, or a hook threw (e.g. a template on an unexpected view model).
	htmx_error: (elt: Element) => {
		failed(elt, "Something went wrong. Please try again.");
	},
});

registerFormProblemsExtension();

/*
 * `#error-banner` is shown while the last request of some element still in the page failed. Tracked per element, not
 * per request: one event can start several requests, in any order, and one succeeding must not hide another's failure.
 * An element swapped out no longer counts.
 */
const failedElements = new Set<Element>();

function failed(elt: Element, message: string): void {
	failedElements.add(elt);
	const banner = document.getElementById("error-banner");
	if (!banner) return;
	banner.textContent = message;
	banner.hidden = false;
}

function succeeded(elt: Element): void {
	failedElements.delete(elt);
	failedElements.forEach(e => { if (!e.isConnected) failedElements.delete(e); });
	const banner = document.getElementById("error-banner");
	if (banner && failedElements.size === 0) banner.hidden = true;
}

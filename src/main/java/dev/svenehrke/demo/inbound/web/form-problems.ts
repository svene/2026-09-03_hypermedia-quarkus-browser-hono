declare const htmx: any;

/**
 * Registers the `form-problems` htmx 4 extension, which shows a form's problem details (RFC 9457) the way the browser
 * shows its own constraint violations. Called once, by the esbuild entry hx-hono.ts, after the `hono` extension, which
 * stops the swap of a form's problem details and does not mark the form failed.
 *
 * It acts only when the request came from a form and the answer is `application/problem+json`:
 * - a problem of one of the application's own types with `errors` (invalid input, or a Business rule that names its
 *   field): each entry whose pointer `#/x` names a field `[name="x"]` of the form gets the entry's `detail` as its
 *   custom validity, cleared by the next edit of the field; the first such field reports it, so the browser shows the
 *   message, focuses the field and marks it `:user-invalid`;
 * - any other entry (a pointer of `#`, a nested pointer, one with no matching field), and a problem without `errors`:
 *   the text goes to the form's `[data-form-problems]` element, else to `#error-banner`. It is `detail` (or `title`)
 *   for the application's own types; for `about:blank` it is a generic text with the status.
 * Sending the form again clears `[data-form-problems]`.
 */
export function registerFormProblemsExtension(): void {
	htmx.registerExtension("form-problems", {
		htmx_before_request: (elt: Element) => {
			if (!(elt instanceof HTMLFormElement)) return;
			const problems = elt.querySelector("[data-form-problems]");
			if (problems) problems.textContent = "";
		},

		htmx_after_request: (elt: Element, detail: any) => {
			if (!(elt instanceof HTMLFormElement)) return;
			const ctx = detail.ctx;
			const contentType: string = ctx.response?.headers?.get?.("content-type") ?? "";
			if (!contentType.includes("application/problem+json")) return;
			showProblem(elt, parse(ctx.text), ctx.response?.status ?? 0);
		},
	});
}

interface Problem {
	type?: string;
	title?: string;
	detail?: string;
	errors?: {detail: string; pointer: string}[];
}

function parse(text: string | undefined): Problem {
	try {
		return text ? JSON.parse(text) : {};
	} catch {
		return {};
	}
}

function showProblem(form: HTMLFormElement, problem: Problem, status: number): void {
	const texts: string[] = [];
	let first: HTMLInputElement | null = null;
	if (!problem.type || problem.type === "about:blank") {
		texts.push(`Request failed (${status}). Please try again.`);
	} else if (Array.isArray(problem.errors)) {
		for (const error of problem.errors) {
			const field = fieldOf(form, error.pointer);
			if (!field) {
				texts.push(error.detail);
				continue;
			}
			field.setCustomValidity(error.detail);
			// One-shot, and assigned rather than added: a second answer for the same field replaces the listener.
			field.oninput = () => {
				field.setCustomValidity("");
				field.oninput = null;
			};
			first ??= field;
		}
	} else {
		texts.push(problem.detail ?? problem.title ?? `Request failed (${status}).`);
	}
	if (texts.length > 0) showText(form, texts.join(" "));
	first?.reportValidity();
}

/** The form's field for a pointer `#/x`; null for `#`, a nested pointer, or no such field. */
function fieldOf(form: HTMLFormElement, pointer: string): HTMLInputElement | null {
	const match = /^#\/([^/]+)$/.exec(pointer ?? "");
	if (!match) return null;
	const name = match[1].replace(/~1/g, "/").replace(/~0/g, "~");
	const field = form.querySelector(`[name="${CSS.escape(name)}"]`);
	return field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement
		? field as HTMLInputElement
		: null;
}

function showText(form: HTMLFormElement, text: string): void {
	const target = form.querySelector("[data-form-problems]");
	if (target) {
		target.textContent = text;
		return;
	}
	const banner = document.getElementById("error-banner");
	if (!banner) return;
	banner.textContent = text;
	banner.hidden = false;
}

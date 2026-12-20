// Behaviour shared by every page of the Windows-style site.
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Tooltips: delay the first, instant while browsing ----------
const tip = $("#tip")!;
let tipTimer: number | undefined, coolTimer: number | undefined, warm = false;
const hideTip = () => tip.classList.remove("show");
document.addEventListener("pointerover", (e) => {
	const el = (e.target as Element).closest<HTMLElement>("[data-tip]");
	clearTimeout(tipTimer);
	if (!el || (el as HTMLButtonElement).disabled) {
		hideTip();
		coolTimer = window.setTimeout(() => (warm = false), 600);
		return;
	}
	clearTimeout(coolTimer);
	const show = () => {
		const r = el.getBoundingClientRect();
		tip.textContent = el.dataset.tip ?? "";
		tip.style.left = Math.max(4, Math.min(r.left + 8, innerWidth - tip.offsetWidth - 8)) + "px";
		tip.style.top = r.bottom + 6 + "px";
		tip.classList.toggle("instant", warm);
		tip.classList.add("show");
		warm = true;
	};
	warm ? show() : (tipTimer = window.setTimeout(show, 500));
});
document.addEventListener("pointerdown", hideTip);

// ---------- Back / Forward: real history first, else the previous / next page ----------
type Step = { href: string; label: string } | undefined;
const seq: { prev?: Step; next?: Step } = JSON.parse($("#seq")?.textContent || "{}");
const nav = (window as unknown as { navigation?: { canGoBack: boolean; canGoForward: boolean; addEventListener: (t: string, f: () => void) => void } }).navigation;
const back = $<HTMLButtonElement>("#back"), fwd = $<HTMLButtonElement>("#fwd");
const canBack = () => Boolean(nav?.canGoBack);
const canFwd = () => Boolean(nav?.canGoForward);
const updateNav = () => {
	if (back) {
		back.disabled = !canBack() && !seq.prev;
		back.dataset.tip = canBack() ? "Back" : seq.prev ? `Previous: ${seq.prev.label}` : "Back";
	}
	if (fwd) {
		fwd.disabled = !canFwd() && !seq.next;
		fwd.dataset.tip = canFwd() ? "Forward" : seq.next ? `Next: ${seq.next.label}` : "Forward";
	}
};
updateNav();
nav?.addEventListener("currententrychange", updateNav);
back?.addEventListener("click", () => (canBack() ? history.back() : seq.prev && (location.href = seq.prev.href)));
fwd?.addEventListener("click", () => (canFwd() ? history.forward() : seq.next && (location.href = seq.next.href)));

// ---------- Panels: the one under the pointer is the active window; minimize rolls up ----------
const panels = $$(".panel");
const activate = (p: Element) => panels.forEach((x) => x.classList.toggle("active", x === p));
panels.forEach((p) => {
	p.addEventListener("pointerenter", () => activate(p));
	p.addEventListener("focusin", () => activate(p));
});
$$<HTMLButtonElement>(".roll-btn").forEach((b) =>
	b.addEventListener("click", () => {
		const min = b.closest(".panel")!.classList.toggle("min");
		b.setAttribute("aria-expanded", String(!min));
		b.querySelector("use")!.setAttribute("href", min ? "#i-max" : "#i-min");
		b.dataset.tip = min ? "Restore" : "Minimize";
	}),
);

// ---------- Explorer: hover or focus previews, click opens ----------
// Every preview is already on the page, stacked in one cell, so the pane never changes height:
// selecting a row only cross-fades to its preview.
const previews = $$(".preview .pv-item");
if (previews.length) {
	let t: number | undefined;
	const rows = () => $$<HTMLTableRowElement>(".lv tr.row").filter((r) => !r.hidden);
	const select = (row: HTMLElement) => {
		$$(".lv tr.row").forEach((r) => r.toggleAttribute("data-selected", r === row));
		previews.forEach((it) => {
			const on = it.dataset.p === row.dataset.p;
			it.classList.toggle("on", on);
			if (on) it.removeAttribute("aria-hidden");
			else it.setAttribute("aria-hidden", "true");
			$$<HTMLAnchorElement>("a", it).forEach((a) => (on ? a.removeAttribute("tabindex") : a.setAttribute("tabindex", "-1")));
		});
	};
	$$<HTMLTableRowElement>(".lv tr.row").forEach((row) => {
		const link = $<HTMLAnchorElement>("a.name", row)!;
		row.addEventListener("pointerenter", (e) => {
			if (e.pointerType !== "mouse") return;
			clearTimeout(t);
			t = window.setTimeout(() => select(row), 70);
		});
		row.addEventListener("pointerleave", () => clearTimeout(t));
		row.addEventListener("click", (e) => {
			if (!(e.target as Element).closest("a")) link.click();
		});
		link.addEventListener("focus", () => select(row));
		link.addEventListener("keydown", (e) => {
			if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
			e.preventDefault();
			const list = rows();
			const i = list.indexOf(row) + (e.key === "ArrowDown" ? 1 : -1);
			$<HTMLAnchorElement>("a.name", list[(i + list.length) % list.length])!.focus();
		});
	});

	// Folder tree (projects page) filters the list; the open folder is kept in the URL
	// (?folder=paper-0), so a link can open the Projects page on a paper's folder.
	const openFolder = (b: HTMLButtonElement, updateUrl: boolean) => {
		$$(".tree button").forEach((x) => x.setAttribute("aria-current", String(x === b)));
		const f = b.dataset.folder!;
		$$<HTMLTableRowElement>(".lv tbody tr").forEach((tr) => {
			tr.hidden = f !== "all" && !(tr.dataset.groups || "").split(" ").includes(f);
		});
		const head = $("#folderhead");
		if (head) head.innerHTML = b.dataset.head || "";
		const first = rows()[0];
		if (first) select(first);
		if (updateUrl) {
			const url = new URL(location.href);
			if (f === "all") url.searchParams.delete("folder");
			else url.searchParams.set("folder", f);
			history.replaceState(history.state, "", url);
		}
	};
	$$<HTMLButtonElement>(".tree button").forEach((b) => b.addEventListener("click", () => openFolder(b, true)));
	const wanted = new URLSearchParams(location.search).get("folder");
	const start = wanted && $<HTMLButtonElement>(`.tree button[data-folder="${CSS.escape(wanted)}"]`);
	if (start) openFolder(start, false);
}

// ---------- Writing: Outlook Express preview ----------
$$<HTMLTableRowElement>(".oe tr.row").forEach((row) => {
	const show = () => {
		$$(".oe tr.row").forEach((r) => r.toggleAttribute("data-selected", r === row));
		const m = $("#msg")!;
		const src = $<HTMLTemplateElement>("#" + row.dataset.m)!;
		m.classList.add("swap");
		window.setTimeout(() => {
			m.replaceChildren(src.content.cloneNode(true));
			m.classList.remove("swap");
		}, reduced ? 0 : 100);
	};
	row.addEventListener("click", show);
	row.addEventListener("focus", show);
	row.addEventListener("keydown", (e) => {
		if (e.key === "Enter") return show();
		if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
		e.preventDefault();
		const list = $$<HTMLTableRowElement>(".oe tr.row");
		const i = list.indexOf(row) + (e.key === "ArrowDown" ? 1 : -1);
		list[(i + list.length) % list.length].focus();
	});
});

// ---------- Modal windows: image preview, message boxes ----------
const openModal = (m: HTMLElement) => {
	m.hidden = false;
	$<HTMLElement>("[data-close].default, [data-close]", m)?.focus();
};
const closeModal = (m: HTMLElement) => (m.hidden = true);
document.addEventListener("click", (e) => {
	const target = e.target as Element;
	const img = target.closest<HTMLImageElement>(".doc img");
	const zoom = $("#zoom");
	if (img && zoom) {
		e.preventDefault();
		$<HTMLImageElement>("#zoom-img")!.src = img.currentSrc || img.src;
		$<HTMLImageElement>("#zoom-img")!.alt = img.alt;
		$("#zoom-title")!.textContent = img.alt ? img.alt.slice(0, 90) : "Image preview";
		openModal(zoom);
		return;
	}
	const modal = target.closest<HTMLElement>(".modal");
	if (modal && (target === modal || target.closest("[data-close]"))) closeModal(modal);
});
document.addEventListener("keydown", (e) => {
	if (e.key !== "Escape") return;
	$$(".modal").forEach((m) => !m.hidden && closeModal(m));
});

// ---------- Contact form: send through Formspree, answer with a message box ----------
const form = $<HTMLFormElement>("#mail");
if (form) {
	const box = $("#msgbox")!;
	const say = (title: string, text: string, ok: boolean) => {
		$("#msgbox-title")!.textContent = title;
		$("#msgbox-text")!.textContent = text;
		$("#msgbox-icon use")!.setAttribute("href", ok ? "#i-info" : "#i-warn");
		openModal(box);
	};
	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const fields = $$<HTMLInputElement | HTMLTextAreaElement>("[required]", form);
		fields.forEach((f) => f.setAttribute("aria-invalid", String(!f.checkValidity())));
		const bad = fields.find((f) => !f.checkValidity());
		if (bad) {
			say("Message not sent", bad.type === "email" && bad.value ? "Enter a valid email address, like you@example.com." : "Fill in your name, email and message, then press Send.", false);
			box.addEventListener("click", () => bad.focus(), { once: true });
			return;
		}
		const send = $<HTMLButtonElement>("#send")!;
		send.disabled = true;
		send.lastChild!.textContent = "Sending…";
		try {
			const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
			if (res.ok) {
				form.reset();
				say("Message sent", "Thanks for reaching out. Your message has been sent and I'll get back to you soon.", true);
			} else {
				const data = await res.json().catch(() => null);
				say("Message not sent", data?.errors?.map((x: { message: string }) => x.message).join(", ") || "The message didn't go through. Try again, or email contact@sgurgul.dev.", false);
			}
		} catch {
			say("Message not sent", "The message didn't go through. Check your connection and try again.", false);
		} finally {
			send.disabled = false;
			send.lastChild!.textContent = "Send";
		}
	});
	form.addEventListener("input", (e) => {
		const f = e.target as HTMLInputElement;
		if (f.getAttribute("aria-invalid") === "true" && f.checkValidity()) f.setAttribute("aria-invalid", "false");
	});
}

// ---------- Window chrome: the real window shrinks into / grows out of a box ----------
// Only transform and opacity animate, around the visible middle of the window, so the
// content itself flies to the taskbar button (or out of the loading dialog) and back.
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const windowAnim = (box: DOMRect, mode: "open" | "close"): Animation | null => {
	const app = $("#app")!;
	if (reduced) return null;
	const r = app.getBoundingClientRect();
	const visTop = Math.max(r.top, 0);
	const visBottom = Math.min(r.bottom, innerHeight);
	const cx = r.left + r.width / 2;
	const cy = (visTop + visBottom) / 2;
	const dx = box.left + box.width / 2 - cx;
	const dy = box.top + box.height / 2 - cy;
	const s = Math.max(0.04, Math.min(1, box.width / r.width));
	app.style.transformOrigin = `${r.width / 2}px ${cy - r.top}px`;
	const away = { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 };
	const home = { transform: "translate(0px, 0px) scale(1)", opacity: 1 };
	const a = app.animate(mode === "close" ? [home, away] : [away, home], {
		duration: mode === "close" ? 240 : 320,
		easing: EASE_OUT,
		fill: "both",
	});
	a.addEventListener("finish", () => {
		if (mode === "open") a.cancel();
	});
	return a;
};

// ---------- Minimize: taskbar + Tip of the Day with investing quotes ----------
const QUOTES: [string, string][] = [
	["Rule No. 1: Never lose money. Rule No. 2: Never forget rule No. 1.", "Warren Buffett"],
	["Price is what you pay. Value is what you get.", "Warren Buffett"],
	["Be fearful when others are greedy and greedy when others are fearful.", "Warren Buffett"],
	["Our favorite holding period is forever.", "Warren Buffett"],
	["It's far better to buy a wonderful company at a fair price than a fair company at a wonderful price.", "Warren Buffett"],
	["Only when the tide goes out do you discover who's been swimming naked.", "Warren Buffett"],
	["Someone's sitting in the shade today because someone planted a tree a long time ago.", "Warren Buffett"],
	["In the short run, the market is a voting machine but in the long run, it is a weighing machine.", "Benjamin Graham"],
	["The investor's chief problem, and even his worst enemy, is likely to be himself.", "Benjamin Graham"],
	["The four most dangerous words in investing are: 'This time it's different.'", "Sir John Templeton"],
	["Bull markets are born on pessimism, grow on skepticism, mature on optimism, and die on euphoria.", "Sir John Templeton"],
	["Know what you own, and know why you own it.", "Peter Lynch"],
	["The big money is not in the buying and selling, but in the waiting.", "Charlie Munger"],
	["The first rule of compounding: never interrupt it unnecessarily.", "Charlie Munger"],
	["It's not whether you're right or wrong that's important, but how much money you make when you're right and how much you lose when you're wrong.", "George Soros"],
];
const app = $("#app")!;
const tipday = $("#tipday")!;
const taskbar = $("#taskbar")!;
let q = Math.floor(Math.random() * QUOTES.length);
const showQuote = () => {
	const [text, who] = QUOTES[q];
	$("#tip-q")!.textContent = text;
	$("#tip-who")!.textContent = who;
};
let savedScroll = 0;
let busy = false;
const minimize = () => {
	if (busy || root.classList.contains("minimized")) return;
	busy = true;
	hideTip();
	showQuote();
	taskbar.hidden = false;
	savedScroll = scrollY;
	const done = () => {
		root.classList.add("minimized");
		app.inert = true;
		app.getAnimations().forEach((a) => a.cancel());
		tipday.hidden = false;
		$<HTMLButtonElement>("#tip-restore")!.focus();
		busy = false;
	};
	const a = windowAnim($("#task-btn")!.getBoundingClientRect(), "close");
	a ? a.addEventListener("finish", done) : done();
};
const restore = () => {
	if (busy || !root.classList.contains("minimized")) return;
	busy = true;
	tipday.hidden = true;
	root.classList.remove("minimized");
	app.inert = false;
	scrollTo({ top: savedScroll, behavior: "instant" });
	const done = () => {
		taskbar.hidden = true;
		busy = false;
	};
	const a = windowAnim($("#task-btn")!.getBoundingClientRect(), "open");
	a ? a.addEventListener("finish", done) : done();
};
$("#win-min")?.addEventListener("click", minimize);
$("#win-close")?.addEventListener("click", minimize);
$("#tip-restore")?.addEventListener("click", restore);
$("#task-btn")?.addEventListener("click", restore);
$("#tip-next")?.addEventListener("click", () => {
	q = (q + 1) % QUOTES.length;
	showQuote();
});
document.addEventListener("keydown", (e) => e.key === "Escape" && restore());

// Maximize: the window fills the screen; press again to restore.
const maxBtn = $<HTMLButtonElement>("#win-max");
maxBtn?.addEventListener("click", () => {
	const max = root.classList.toggle("maximized");
	maxBtn.setAttribute("aria-label", max ? "Restore window" : "Maximize window");
	maxBtn.dataset.tip = max ? "Restore" : "Maximize";
	maxBtn.querySelector("use")!.setAttribute("href", max ? "#i-restore" : "#i-max");
	try {
		sessionStorage.setItem("maximized", max ? "1" : "");
	} catch {}
});
try {
	if (sessionStorage.getItem("maximized") && maxBtn) maxBtn.click();
} catch {}

// ---------- Boot: first visit only, a progress dialog, then the window zooms open ----------
if (root.classList.contains("booting")) {
	const fill = $("#barfill")!;
	let done = false;
	const finish = () => {
		if (done) return;
		done = true;
		const from = $("#dlg")!.getBoundingClientRect();
		// The animation's first frame (tiny, transparent) applies before the next paint,
		// so removing the class doesn't flash the full window.
		root.classList.remove("booting");
		windowAnim(from, "open");
		try {
			localStorage.setItem("booted", "1");
		} catch {}
	};
	$("#skip")!.addEventListener("click", finish);
	document.addEventListener("keydown", finish, { once: true });
	let p = 0;
	const step = () => {
		if (done) return;
		p = Math.min(100, p + 9 + Math.random() * 12);
		fill.style.width = Math.round(p / 5) * 5 + "%";
		p < 100 ? window.setTimeout(step, 90) : window.setTimeout(finish, 160);
	};
	window.setTimeout(step, 120);
	// Never hold the page longer than 3 seconds.
	window.setTimeout(finish, 3000);
}

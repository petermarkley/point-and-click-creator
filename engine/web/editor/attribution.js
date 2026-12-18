// The dialog that asks who to credit for imported files and other works. Plain script: adds to window.PNC.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});
  const CC = "https://creativecommons.org/";
  // [name, link], the ones seen most on sites that share free assets first
  const LICENSES = [
    ["CC0", CC + "publicdomain/zero/1.0/"],
    ["CC BY 4.0", CC + "licenses/by/4.0/"],
    ["CC BY 3.0", CC + "licenses/by/3.0/"],
    ["CC BY 2.5", CC + "licenses/by/2.5/"],
    ["CC BY 2.0", CC + "licenses/by/2.0/"],
    ["CC BY-SA 4.0", CC + "licenses/by-sa/4.0/"],
    ["CC BY-SA 3.0", CC + "licenses/by-sa/3.0/"],
    ["CC BY-NC 4.0", CC + "licenses/by-nc/4.0/"],
    ["CC BY-NC 3.0", CC + "licenses/by-nc/3.0/"],
    ["CC BY-NC-SA 4.0", CC + "licenses/by-nc-sa/4.0/"],
    ["CC BY-ND 4.0", CC + "licenses/by-nd/4.0/"],
    ["CC BY-NC-ND 4.0", CC + "licenses/by-nc-nd/4.0/"],
  ];
  const OTHER = "other";
  const CREDIT_HEADINGS = ["Music", "Sounds", "Images", "CGI assets"];
  let count = 0; // for pairing labels with inputs

  function el(tag, props, ...children) {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children);
    return e;
  }
  function row(text, input) {
    input.id = "attribution-" + count++;
    return el("div", { className: "field" }, el("label", { textContent: text, htmlFor: input.id }), input);
  }
  // A typed link made whole, "" if left empty, or null if it is not a web address
  function link(text) {
    let t = text.trim();
    if (!t) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = "https://" + t;
    return /^https?:\/\/[^\s/]+\.\S+$/i.test(t) ? t : null;
  }

  // The inputs for one credit. read() gives {value} or {error, input}.
  function creditForm(name, about, auxiliary) {
    const had = about || {}, known = LICENSES.find(([k, url]) => k === had.license && (!had.licenseUrl || had.licenseUrl === url));
    const on = auxiliary ? null : el("input", { type: "checkbox", checked: !!had.credited });
    const heading = auxiliary && el("select", {}, ...CREDIT_HEADINGS.map((k) => el("option", { value: k, textContent: k })));
    if (heading) heading.value = had.heading || "CGI assets";
    const author = el("input", { value: had.author || "", autocomplete: "off", maxLength: 1000 });
    const title = el("input", { value: had.title || "", autocomplete: "off", maxLength: 1000, placeholder: "What its creator called it" });
    const license = el("select", {}, el("option", { value: "", textContent: "Choose a license" }),
      ...LICENSES.map(([k]) => el("option", { value: k, textContent: k })), el("option", { value: OTHER, textContent: "Other" }));
    license.value = known ? known[0] : had.license ? OTHER : "";
    const otherName = el("input", { value: known ? "" : had.license || "", autocomplete: "off", maxLength: 1000, placeholder: "For example: Used with permission" });
    const otherUrl = el("input", { value: known ? "" : had.licenseUrl || "", autocomplete: "off", maxLength: 1000, placeholder: "Optional" });
    const source = el("input", { value: had.url || "", autocomplete: "off", maxLength: 1000, placeholder: "The page you found it on" });
    const edited = el("input", { type: "checkbox", checked: !!had.edited });
    const other = el("div", {}, row("License name", otherName), row("License link", otherUrl));
    const details = el("div", {}, row("Author", author), row("Title", title), row("License", license), other, row("Source link", source),
      el("label", { className: "check" }, edited, auxiliary ? "I edited this work" : "I edited this file"));
    const show = () => { details.hidden = !!on && !on.checked; other.hidden = license.value !== OTHER; };
    if (on) on.onchange = () => { show(); if (on.checked) author.focus(); };
    license.onchange = show;
    show();

    function read() {
      if (on && !on.checked) return { value: null };
      if (heading && !CREDIT_HEADINGS.includes(heading.value)) return { error: "Choose a credits heading.", input: heading };
      const custom = license.value === OTHER, licenseName = custom ? otherName.value.trim() : license.value;
      const url = link(source.value), licenseUrl = custom ? link(otherUrl.value) : (LICENSES.find(([k]) => k === licenseName) || [])[1];
      if (!author.value.trim()) return { error: "Enter the author.", input: author };
      if (!title.value.trim()) return { error: "Enter the title.", input: title };
      if (!licenseName) return { error: custom ? "Enter the license's name." : "Choose the license.", input: custom ? otherName : license };
      if (licenseUrl === null) return { error: "The license link is not a web address.", input: otherUrl };
      if (url === null) return { error: "The source link is not a web address.", input: source };
      if (licenseUrl && licenseUrl.length > 1000) return { error: "The license link is too long.", input: otherUrl };
      if (url.length > 1000) return { error: "The source link is too long.", input: source };
      const value = { author: author.value.trim(), title: title.value.trim(), license: licenseName, licenseUrl, url, edited: edited.checked };
      if (heading) value.heading = heading.value;
      return { value };
    }
    const box = el("div", { className: "attribution-file" },
      ...(auxiliary ? [row("Heading", heading)] : [
        el("div", { className: "attribution-name", textContent: name }),
        el("label", { className: "check" }, on, "Attribute?")]), details);
    return { name, box, read };
  }

  // Items are {name, about}; for auxiliary credits, about also has a heading and no Attribute? checkbox.
  // save gets one answer per item, null where Attribute? is off,
  // and its errors show in the dialog. Resolves true once saved, false if cancelled.
  PNC.askAttribution = function (dialog, { heading, action, items, save, auxiliary = false }) {
    return new Promise((resolve) => {
      let saving = false, saved = false;
      // Not left to the close event: that waits for a frame, and can arrive after the dialog's next opening
      const finish = () => {
        dialog.onclose = dialog.oncancel = null;
        if (dialog.open) dialog.close();
        dialog.replaceChildren();
        resolve(saved);
      };
      const forms = items.map((k) => creditForm(k.name, k.about, auxiliary));
      const error = el("p", { className: "bad", role: "alert" });
      const cancel = el("button", { type: "button", textContent: "Cancel", onclick: finish });
      const ok = el("button", { type: "submit", className: "primary", textContent: action });
      const form = el("form", { noValidate: true },
        el("h2", { id: "attribution-heading", textContent: heading }),
        el("p", { textContent: auxiliary ? "Credit a work that is part of the game but not a file managed here."
          : "Turn on Attribute? for work by someone who should be credited, such as Creative Commons work. Its author, title and license links go in the game's credits." }),
        el("div", { className: "attribution-files" }, ...forms.map((k) => k.box)),
        error, el("div", { className: "buttons" }, cancel, ok));
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        error.textContent = "";
        const answers = [];
        for (const k of forms) {
          const { value, error: problem, input } = k.read();
          if (problem) {
            error.textContent = forms.length > 1 ? `${k.name}: ${problem}` : problem;
            input.focus();
            return;
          }
          answers.push(value);
        }
        saving = ok.disabled = cancel.disabled = true;
        try {
          await save(answers);
          saved = true;
        } catch (x) {
          error.textContent = x.message;
        }
        saving = ok.disabled = cancel.disabled = false;
        if (saved) finish();
      };
      dialog.oncancel = (e) => {
        e.preventDefault();
        if (!saving) finish();
      };
      // A second Escape can close it without asking
      dialog.onclose = () => {
        if (dialog.open) return; // left over from the last time
        if (saving) dialog.showModal();
        else finish();
      };
      dialog.replaceChildren(form);
      dialog.showModal();
    });
  };
})();

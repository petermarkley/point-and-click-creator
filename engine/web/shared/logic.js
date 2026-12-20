// Game variables, conditions and changes, used by both editor and player. Plain script: adds to window.PNC.
//
// variable  {id, name, type: "bool" | "int" | "enum", initial, min, max (int only),
//            values: [{id, name}] (enum only; a value is stored as its id), score: show on the score page}
// test      {v: variable id, op, x}   one line of a condition; a condition is a list of tests that must all hold
// change    {v: variable id, op, x}
//            hud: show in the top right corner while playing
// action    {when: [tests], set: [changes], go: node id or null, win: bool,
//            text, sound, cursor: optional, described in media.js}
// A zone has an ordered list of actions. Clicking it does the first one whose condition holds;
// if none holds the zone is switched off: it does not react to the mouse at all.
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});

  // [op, label]; labels read after the variable's name
  PNC.TESTS = {
    bool: [["true", "is true"], ["false", "is false"]],
    int: [["eq", "="], ["ne", "≠"], ["lt", "<"], ["le", "≤"], ["gt", ">"], ["ge", "≥"]],
    enum: [["is", "is"], ["not", "is not"]],
  };
  PNC.CHANGES = {
    bool: [["true", "becomes true"], ["false", "becomes false"], ["flip", "flips"]],
    int: [["set", "becomes"], ["add", "goes up by"], ["sub", "goes down by"]],
    enum: [["set", "becomes"], ["next", "moves to the next value"]],
  };
  // Does this op take a value?
  PNC.takesValue = (type, op) => type !== "bool" && op !== "next";

  // Focal blur. The game has defaults, project.focus = {on, distance, fstop}, and a node can override
  // any of the three with its own node.focus. Distance is in scene units. Keep in step with focus_of in server.py.
  PNC.FOCUS = { on: false, distance: 10, fstop: 2.8 };
  PNC.focusOf = (project, node) => ({ ...PNC.FOCUS, ...(project.focus || {}), ...((node && node.focus) || {}) });

  PNC.initialState = (variables) => Object.fromEntries(variables.map((v) => [v.id, v.initial]));

  PNC.test = function (t, state) {
    const v = state[t.v];
    switch (t.op) {
      case "true": return v === true;
      case "false": return v === false;
      case "eq": case "is": return v === t.x;
      case "ne": case "not": return v !== undefined && v !== t.x;
      case "lt": return v < t.x;
      case "le": return v <= t.x;
      case "gt": return v > t.x;
      case "ge": return v >= t.x;
    }
    return false;
  };
  PNC.holds = (when, state) => (when || []).every((t) => PNC.test(t, state));

  // A new state with the changes made, in order. Whole numbers stay within their variable's range.
  PNC.apply = function (changes, state, variables) {
    const out = { ...state };
    for (const c of changes || []) {
      const v = variables.find((k) => k.id === c.v);
      if (!v) continue;
      const now = out[c.v];
      if (v.type === "bool") out[c.v] = c.op === "flip" ? !now : c.op === "true";
      else if (v.type === "int") {
        const next = c.op === "set" ? c.x : c.op === "add" ? now + c.x : now - c.x;
        out[c.v] = Math.min(v.max, Math.max(v.min, Math.round(next)));
      } else if (c.op === "next") {
        const i = v.values.findIndex((k) => k.id === now);
        out[c.v] = v.values[(i + 1) % v.values.length].id;
      } else out[c.v] = c.x;
    }
    return out;
  };

  // The action a click on this zone would do now, or null if the zone is switched off
  PNC.outcome = (zone, state) => zone.actions.find((a) => PNC.holds(a.when, state)) || null;

  // Does this action do anything? A cursor on its own does not count.
  PNC.does = (a) => !!(a.go || a.win || a.set.length || a.text || a.sound);

  // Every value a variable can take
  PNC.domain = function (v) {
    if (v.type === "bool") return [false, true];
    if (v.type === "enum") return v.values.map((k) => k.id);
    const out = [];
    for (let i = v.min; i <= v.max; i++) out.push(i);
    return out;
  };

  // Can this variable hold this value?
  PNC.valid = function (v, x) {
    if (v.type === "bool") return typeof x === "boolean";
    if (v.type === "enum") return v.values.some((k) => k.id === x);
    return Number.isInteger(x) && x >= v.min && x <= v.max;
  };

  // How a value is shown to people
  PNC.showValue = function (v, x) {
    if (v.type === "bool") return x ? "Yes" : "No";
    if (v.type === "enum") { const k = v.values.find((k) => k.id === x); return k ? k.name : "?"; }
    return String(x);
  };
})();

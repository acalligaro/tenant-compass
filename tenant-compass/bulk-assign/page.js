// MAIN world, every frame of the Intune portal. Off by default: it changes existing policies, and they reach devices.
// All frames: the Graph bridge observes the⁣​​‌​‌​​​​​​‌​​‌​‍​⁣ portal's token and serves the top frame.
// Top frame: floating button, policy list as in As-Built, target and scope tags, confirmation, sequential run.
// A run only adds: existing assignments and scope tags are read first and sent back (bulk-assign/lib.js).
(() => {
  const B = globalThis.BulkAssignLib, A = globalThis.TenantCompassAssign, P = globalThis.PolicyImportLib, S = globalThis.AsBuiltLib, bridge = window.__tenantCompassGraphBridge;
  if (!B || !A || !P || !S || !bridge) return;
  const T = (k, v) => (globalThis.__tenantCompassI18n ? globalThis.__tenantCompassI18n.t(k, v) : k);

  // ADMX and lookups use the same write scope as profiles: tokenInfo⁣​​‌​‌​​​​​​‌​​‌​‍​⁣ knows only the types Policy Import creates.
  const info = t => {
    const i = P.tokenInfo(t), mobile = P.tokenScopes(t).scopes.includes('DeviceManagementApps.ReadWrite.All');
    return { tid: i.tid, kinds: i.kinds.length || mobile ? [...i.kinds.filter(A.assignable), ...(i.kinds.includes('dc') ? ['admx'] : []), ...(mobile ? ['app'] : []), 'meta'] : [] };
  };
  const graph = bridge({ channel: 'bulkAssign', info, jwtsIn: P.jwtsIn, ops: { ...bridge.assignOps(A),
    list: (token, kind, { rich } = {}) => bridge.readAll(B.listUrl(kind, !!rich), token),
    groupNames: (token, kind, { ids } = {}) => bridge.readAll(B.groupNamesUrl(ids), token) } });
  if (!graph) return;

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const SCRIPTS = new Set(['ps', 'sh', 'cattr']);
  const INTENTS = { required: 'bulkAssign.intent.required', available: 'bulkAssign.intent.available', availableWithoutEnrollment: 'bulkAssign.intent.availableWithoutEnrollment', uninstall: 'bulkAssign.intent.uninstall' };
  const SHORT = { required: 'bulkAssign.short.required', available: 'bulkAssign.short.available', availableWithoutEnrollment: 'bulkAssign.short.availableWithoutEnrollment', uninstall: 'bulkAssign.short.uninstall' };
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    :host { all: initial; color-scheme: light; }
    * { box-sizing: border-box; font: 13px/1.45 "Segoe UI Variable", "Segoe UI", system-ui, sans-serif; }
    .fab { position: fixed; left: 20px; bottom: 228px; z-index: 2147483000; background: linear-gradient(135deg, #0078d4, #5b5fc7); color: #fff; border: 0;
           border-radius: 999px; padding: 10px 18px; font-weight: 600; cursor: pointer; box-shadow: 0 6px 20px rgba(0,120,212,.35); }
    .panel { position: fixed; left: 240px; bottom: 20px; z-index: 2147483001; width: 520px; max-height: 84vh; display: flex; flex-direction: column;
             background: #fff; color: #1b1a19; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.05); }
    .head { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; color: #fff; font-size: 15px; font-weight: 600;
            background: linear-gradient(135deg, #0078d4, #5b5fc7); }
    .bar { display: flex; gap: 8px; padding: 10px 16px 0; align-items: center; color: #484644; font-size: 12px; overflow-wrap: anywhere; }
    .bar[hidden] { display: none; }
    .bar input[type=search], .bar select { flex: 1; min-width: 0; padding: 6px 8px; border: 1px solid #e1dfdd; border-radius: 10px; background: #faf9f8; color: #323130; outline: none; }
    .list { overflow: auto; flex: 1; padding: 6px 10px; min-height: 120px; }
    label.row { display: flex; gap: 10px; align-items: flex-start; padding: 6px 8px; border-radius: 10px; cursor: pointer; }
    label.row:hover { background: #f3f2f1; }
    .row small { display: block; color: #605e5c; font-size: 11.5px; }
    .row small.failed { color: #a4262c; }
    .row small.done { color: #107c10; }
    .row small.unknown, .row small.skipped { color: #8a5300; font-weight: 600; }
    .chip { display: inline-block; margin-left: 6px; padding: 0 7px; border-radius: 999px; background: #eff6fc; color: #005a9e; font-size: 11px; }
    .chip.on { background: #dff6dd; color: #0e700e; }
    .chip.off { background: #f3f2f1; color: #605e5c; }
    .chip.unread { background: #fff4ce; color: #8a5300; }
    .tip { position: fixed; z-index: 2147483003; max-width: 360px; padding: 10px 12px; border-radius: 10px; background: #1b1a19; color: #fff;
           box-shadow: 0 8px 24px rgba(0,0,0,.3); pointer-events: none; overflow-wrap: anywhere; }
    .tip[hidden] { display: none; }
    .tip b { display: block; margin-top: 6px; font-weight: 600; color: #c7e0f4; }
    .tip b:first-child { margin-top: 0; }
    .tip div { padding-left: 10px; font-size: 12px; }
    input[type=checkbox] { flex: none; width: 16px; height: 16px; margin: 2px 0 0; accent-color: #0078d4; cursor: pointer; }
    .foot { padding: 12px 16px 14px; margin-top: 10px; border-top: 1px solid #f3f2f1; display: flex; flex-direction: column; gap: 10px; }
    button.act { flex: 1; background: #0078d4; color: #fff; border: 0; border-radius: 10px; padding: 8px 10px; font-weight: 600; cursor: pointer; }
    button.act:hover:not(:disabled) { background: #106ebe; }
    button.act.ghost { background: #eff6fc; color: #005a9e; }
    button.act:disabled { background: #e1dfdd; color: #a19f9d; cursor: default; }
    button.act.clear { flex: none; padding: 6px 10px; white-space: nowrap; }
    .summary { margin-top: 4px; padding: 10px 16px 0; border-top: 1px solid #f3f2f1; color: #1b1a19; font-size: 12px; font-weight: 600; }
    .tools { display: flex; gap: 6px; }
    button.x { background: rgba(255,255,255,.15); color: #fff; border: 0; width: 28px; height: 28px; border-radius: 50%; font-size: 16px; cursor: pointer; }
    .progress { height: 8px; border-radius: 999px; background: #edebe9; overflow: hidden; display: none; }
    .progress.on { display: block; }
    .progress i { display: block; height: 100%; width: 0; border-radius: inherit; background: #0078d4; transition: width .2s ease; }
    .status { color: #605e5c; min-height: 18px; font-size: 12px; }
    .dialog { position: fixed; inset: 0; z-index: 2147483002; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.4); }
    .card { width: 480px; max-width: calc(100vw - 40px); background: #fff; color: #1b1a19; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 10px;
            box-shadow: 0 20px 50px rgba(0,0,0,.3); }
    .card h2 { margin: 0; font-size: 16px; font-weight: 600; }
    .card p { margin: 0; overflow-wrap: anywhere; }
    .card .btns { display: flex; gap: 8px; }
    ${window.__tenantCompassAssignForm.css}
  `);

  let panel = null, poll = 0, running = false, items = null, lastStatus = '', form = null;
  const names = { groups: new Map(), filters: new Map(), tags: new Map() }; // ID -> display name, for the filters and the tooltip
  const checked = new Set(), results = new Map(), ui = {};

  const directoryName = () => document.querySelector('.fxs-avatarmenu-tenant')?.textContent.trim() || '';
  const selected = () => (items || []).filter(i => checked.has(i.key));
  function setStatus(text) { lastStatus = text; if (panel) ui.status.textContent = text; }

  function visible() {
    const q = ui.search.value.trim().toLowerCase(), kind = ui.type.value, os = ui.os.value, by = { group: ui.group.value, filter: ui.filter.value, tag: ui.tag.value, state: ui.state.value };
    return (items || []).filter(i => (!kind || i.kind === kind) && (!os || S.platformsOf(i).includes(os)) && (!q || String(i.name).toLowerCase().includes(q)) && B.matches(i, by));
  }

  const groupLabel = ref => (ref === 'allUsers' ? T('assignForm.allUsers') : ref === 'allDevices' ? T('assignForm.allDevices') : names.groups.get(ref) || ref);
  const tagLabel = id => names.tags.get(id) || id;

  // Badge of a row: assigned or not. An app shows its deployment types instead, as they differ a lot (required installs, available does not).
  function stateChip(i) {
    const on = B.isAssigned(i), types = i.kind === 'app' && on ? [...new Set(i.assignments.filter(a => !B.isExclusion(a?.target)).map(a => (SHORT[a?.intent] ? T(SHORT[a.intent]) : a?.intent || '?')))] : [];
    const text = on === null ? T('bulkAssign.hover.unread') : !on ? T('bulkAssign.state.none') : types.length ? types.join(' · ') : T('bulkAssign.state.assigned');
    return el('span', { className: 'chip ' + (on === null ? 'unread' : on ? 'on' : 'off'), textContent: text });
  }

  // Tooltip of a row: its assignments grouped like the portal (deployment type for an app, included then excluded otherwise), filter, scope tags.
  function assignmentText(i, a) {
    const t = a?.target || {}, ref = B.targetRef(t), f = B.filterOf(t);
    const target = ref ? groupLabel(ref) : String(t['@odata.type'] || '?').replace('#microsoft.graph.', '');
    const filter = f ? ' · ' + T('bulkAssign.hover.filter', { name: names.filters.get(f) || f, mode: T(t.deviceAndAppManagementAssignmentFilterType === 'exclude' ? 'assignForm.exclude' : 'assignForm.include') }) : '';
    return (i.kind === 'app' && B.isExclusion(t) ? T('bulkAssign.hover.line', { mode: T('bulkAssign.hover.excluded'), target }) : target) + filter;
  }
  const sectionLabel = key => (key === 'include' ? T('bulkAssign.hover.included') : key === 'exclude' ? T('bulkAssign.hover.excluded') : INTENTS[key] ? T(INTENTS[key]) : key || '?');
  function tipContent(i) {
    const parts = !i.assignments ? [el('b', { textContent: T('bulkAssign.hover.unread') })]
      : B.sections(i).flatMap(s => [el('b', { textContent: sectionLabel(s.key) }), ...s.list.map(a => el('div', { textContent: assignmentText(i, a) }))]);
    if (!parts.length) parts.push(el('b', { textContent: T('bulkAssign.hover.none') }));
    if (i.tags) parts.push(el('b', { textContent: T('bulkAssign.hover.tags') }), el('div', { textContent: i.tags.map(tagLabel).join(', ') }));
    return parts;
  }
  // Beside the row, on the side of the panel with room, kept inside the window.
  function showTip(row, i) {
    ui.tip.replaceChildren(...tipContent(i));
    ui.tip.hidden = false;
    const r = row.getBoundingClientRect(), w = ui.tip.offsetWidth, h = ui.tip.offsetHeight;
    ui.tip.style.left = `${r.right + 12 + w < innerWidth ? r.right + 12 : Math.max(8, r.left - w - 12)}px`;
    ui.tip.style.top = `${Math.max(8, Math.min(r.top, innerHeight - h - 8))}px`;
  }
  const hideTip = () => { if (ui.tip) ui.tip.hidden = true; };

  // Choices of the three filters, from the rows. A choice that no row holds any more goes back to "any".
  function fillFacets() {
    if (!panel || !items) return;
    const f = B.facets(items);
    const fill = (select, anyKey, ids, label) => {
      const keep = select.value;
      select.replaceChildren(el('option', { value: '', textContent: T(anyKey) }),
        ...ids.map(id => [id, label(id)]).sort((a, b) => a[1].localeCompare(b[1], 'fr')).map(([value, textContent]) => el('option', { value, textContent })));
      select.value = ids.includes(keep) ? keep : '';
    };
    fill(ui.group, 'bulkAssign.ui.anyGroup', f.groups, groupLabel);
    fill(ui.filter, 'bulkAssign.ui.anyFilter', f.filters, id => names.filters.get(id) || id);
    fill(ui.tag, 'bulkAssign.ui.anyTag', f.tags, tagLabel);
  }

  function resultLine(labelKey, r) {
    if (!r) return [];
    const text = r.status === 'done' ? T('bulkAssign.res.done') : r.status === 'already' ? T('bulkAssign.res.already') : r.status === 'unknown' ? T('bulkAssign.res.unknown') : r.status === 'notSent' ? T('bulkAssign.res.notSent') : T(r.error || '');
    return [el('small', { className: r.status === 'already' ? '' : r.status, textContent: `${T(labelKey)} : ${text}` })];
  }

  function renderList() {
    if (!panel) return;
    hideTip(); // the row under the mouse is about to be replaced
    ui.list.replaceChildren(...visible().map(i => {
      const box = el('input', { type: 'checkbox', checked: checked.has(i.key), disabled: running, onchange: () => { box.checked ? checked.add(i.key) : checked.delete(i.key); renderGo(); },
        onfocus: () => showTip(row, i), onblur: hideTip });
      const r = results.get(i.key);
      const row = el('label', { className: 'row', onmouseenter: () => showTip(row, i), onmouseleave: hideTip }, box,
        el('span', {}, i.name, stateChip(i), el('small', {}, i.type, ...S.platformsOf(i).map(o => el('span', { className: 'chip', textContent: o }))),
          ...resultLine('bulkAssign.res.assign', r?.assign), ...resultLine('bulkAssign.res.tags', r?.tags)));
      return row;
    }));
    renderGo();
  }

  function renderGo() {
    if (!panel) return;
    const sel = selected(), n = sel.length, v = form.value();
    ui.go.textContent = T('bulkAssign.ui.go', { n });
    // Live count while checking, per type: the form below applies to every type, not only to the apps.
    const kinds = new Map();
    for (const i of sel) kinds.set(i.kind, (kinds.get(i.kind) || 0) + 1);
    ui.summary.textContent = n ? T('bulkAssign.ui.summary', { n, list: [...kinds].map(([k, c]) => `${T('asBuilt.src.' + k)} (${c})`).join(', ') }) : T('bulkAssign.ui.summaryNone');
    // Deployment type of the apps checked: only the types one of them takes, no default. A wrong choice would install or remove software.
    const apps = sel.filter(i => i.kind === 'app'), allowed = new Set(apps.flatMap(i => A.appIntents(i.odata)));
    ui.intentRow.hidden = !v.target || !apps.length;
    ui.intentLabel.textContent = T('bulkAssign.ui.intent', { n: apps.length });
    for (const o of ui.intent.options) o.disabled = !!o.value && !allowed.has(o.value);
    if (ui.intent.selectedOptions[0]?.disabled) ui.intent.value = '';
    ui.go.disabled = running || !n || !v.complete || (!v.target && !v.tagIds.length) || (!!v.target && !!apps.length && !ui.intent.value);
    const shown = visible();
    ui.all.disabled = running || !shown.length;
    ui.all.checked = !!shown.length && shown.every(i => checked.has(i.key));
    ui.clear.textContent = T('assignForm.clear', { n });
    ui.clear.disabled = running || !n;
  }

  async function load() {
    setStatus(T('bulkAssign.status.loading'));
    const tenant = graph.tenantNow(), errors = [], unread = [];
    const lists = await Promise.all(B.KINDS.filter(k => tenant.kinds.includes(k)).map(async kind => {
      const { rows, rich, error } = await B.loadKind(kind, graph.call);
      if (error) { errors.push(T('asBuilt.src.' + kind)); return []; }
      if (!rich) unread.push(T('asBuilt.src.' + kind));
      return rows.map(raw => ({ ...S.policySummary(kind, raw), key: kind + ':' + raw.id, odata: raw['@odata.type'],
        assignments: rich ? B.listedAssignments(raw) : null, tags: B.tagsOf(raw) }));
    }));
    items = lists.flat().sort((a, b) => String(a.name).localeCompare(String(b.name), 'fr'));
    // Names for the filters and the tooltip. A list that cannot be read leaves IDs.
    const ok = r => r.status >= 200 && r.status < 300;
    const [t, f, g] = await Promise.all([graph.call('tags', 'meta'), graph.call('filters', 'meta'), B.groupNames(B.facets(items).groups, graph.call)]);
    if (ok(t)) names.tags = new Map((t.body?.value || []).map(x => [String(x.id), x.displayName]));
    if (ok(f)) names.filters = new Map((f.body?.value || []).map(x => [x.id, x.displayName]));
    names.groups = g;
    fillFacets();
    const oses = [...new Set(items.flatMap(S.platformsOf))].sort((a, b) => a.localeCompare(b, 'fr'));
    if (panel) ui.os.replaceChildren(el('option', { value: '', textContent: T('bulkAssign.ui.allOs') }), ...oses.map(o => el('option', { value: o, textContent: o })));
    setStatus(T('bulkAssign.status.count', { n: items.length }) + (errors.length ? ` · ${T('bulkAssign.err.source', { list: errors.join(', ') })}` : '')
      + (unread.length ? ` · ${T('bulkAssign.status.unread', { list: unread.join(', ') })}` : ''));
    renderList();
    form.load();
  }

  function askConfirm() {
    const todo = selected(), tenant = graph.tenantNow(), v = form.value();
    if (!todo.length || !tenant) return;
    const scripts = v.target ? todo.filter(i => SCRIPTS.has(i.kind)).length : 0, apps = v.target ? todo.filter(i => i.kind === 'app').length : 0, intent = ui.intent.value;
    const close = () => dialog.remove();
    const cancel = el('button', { className: 'act ghost', textContent: T('bulkAssign.confirm.cancel'), onclick: close });
    const ok = el('button', { className: 'act', textContent: T('bulkAssign.confirm.ok'), onclick: () => { close(); run(todo, { target: v.target, intent, tagIds: v.tagIds, tid: tenant.tid, groupName: v.groupName }); } });
    const dialog = el('div', { className: 'dialog', onkeydown: e => { if (e.key === 'Escape') close(); } }, el('div', { className: 'card', role: 'dialog', ariaModal: 'true' },
      el('h2', { textContent: T('bulkAssign.confirm.title', { n: todo.length }) }),
      el('p', { textContent: T('bulkAssign.confirm.tenant', { directory: directoryName() || '?', tid: tenant.tid }) }),
      ...(v.target ? [el('p', { textContent: T('bulkAssign.confirm.target', { target: v.describe }) })] : []),
      ...(v.tagIds.length ? [el('p', { textContent: T('bulkAssign.confirm.tags', { tags: v.tagNames.join(', ') }) })] : []),
      el('p', { textContent: T('bulkAssign.confirm.effect') }),
      ...(scripts ? [el('p', { textContent: T('bulkAssign.confirm.scripts', { n: scripts }) })] : []),
      ...(apps ? [el('p', { textContent: T('bulkAssign.confirm.apps', { n: apps, intent: T(INTENTS[intent]) }) })] : []),
      el('div', { className: 'btns' }, cancel, ok)));
    ui.root.append(dialog);
    cancel.focus(); // safe default: Enter cancels
  }

  async function run(todo, plan) {
    running = true;
    renderList();
    if (panel) { ui.progress.classList.add('on'); ui.fill.style.width = '0'; }
    setStatus(T('bulkAssign.status.running', { done: 0, total: todo.length }));
    if (plan.target?.groupId && plan.groupName) names.groups.set(plan.target.groupId, plan.groupName);
    const out = await B.runBulk(todo, plan, graph.call, {
      pause: sleep,
      delay: Number(document.documentElement.dataset.tenantCompassPaceBulkAssign) * 1000 || 0, // ⚙ menu, see shared/pace.js
      onProgress: (i, res) => {
        results.set(todo[i].key, res);
        Object.assign(todo[i], B.afterRun(todo[i], plan, res));
        // Applied or already⁣​​‌​‌​​​​​​‌​​‌​‍​⁣ there: not offered again. Failed lines stay checked for another try.
        if ([res.assign, res.tags].filter(Boolean).every(r => r.status === 'done' || r.status === 'already')) checked.delete(todo[i].key);
        setStatus(T('bulkAssign.status.running', { done: i + 1, total: todo.length }));
        if (panel) ui.fill.style.width = `${Math.round(100 * (i + 1) / todo.length)}%`;
        renderList();
      },
    });
    running = false;
    const lines = out.flatMap(r => [r.assign, r.tags]).filter(Boolean), n = s => lines.filter(r => r.status === s).length;
    fillFacets();
    setStatus(T('bulkAssign.status.done', { done: n('done'), already: n('already'), skipped: n('skipped') + n('notSent'), failed: n('failed'), unknown: n('unknown') }));
    renderList();
    setTimeout(() => ui.progress?.classList.remove('on'), 1500);
  }

  // One⁣​​‌​‌​​​​​​‌​​‌​‍​⁣ panel at a time, see shared/drag.js. A running series goes on when the panel closes.
  const opened = window.__tenantCompassExclusive ? window.__tenantCompassExclusive('bulk-assign', () => { if (panel) toggle(); }) : () => {};

  function toggle() {
    if (panel) { panel.remove(); panel = null; clearInterval(poll); hideTip(); return; }
    ui.tenant = el('div', { textContent: T('bulkAssign.status.searching') });
    ui.search = el('input', { type: 'search', placeholder: T('bulkAssign.ui.search'), title: T('bulkAssign.ui.search'), oninput: renderList });
    ui.all = el('input', { type: 'checkbox', title: T('bulkAssign.ui.selectAll'), onchange: () => {
      for (const i of visible()) ui.all.checked ? checked.add(i.key) : checked.delete(i.key);
      renderList();
    } });
    // Rows hidden by the filters included, unlike the box above.
    ui.clear = el('button', { className: 'act ghost clear', disabled: true, textContent: T('assignForm.clear', { n: 0 }), title: T('assignForm.clearTitle'), onclick: () => { checked.clear(); renderList(); } });
    ui.type = el('select', { onchange: renderList }, el('option', { value: '', textContent: T('bulkAssign.ui.allTypes') }), ...B.KINDS.map(k => el('option', { value: k, textContent: T('asBuilt.src.' + k) })));
    ui.os = el('select', { onchange: renderList }, el('option', { value: '', textContent: T('bulkAssign.ui.allOs') }));
    ui.state = el('select', { onchange: renderList, title: T('bulkAssign.ui.stateFilter') }, el('option', { value: '', textContent: T('bulkAssign.ui.anyState') }),
      el('option', { value: 'assigned', textContent: T('bulkAssign.state.assigned') }), el('option', { value: 'none', textContent: T('bulkAssign.state.none') }),
      el('optgroup', { label: T('bulkAssign.ui.appsOnly') }, ...Object.entries(SHORT).map(([value, key]) => el('option', { value, textContent: T(key) }))));
    ui.group = el('select', { onchange: renderList, title: T('bulkAssign.ui.groupFilter') }, el('option', { value: '', textContent: T('bulkAssign.ui.anyGroup') }));
    ui.filter = el('select', { onchange: renderList, title: T('bulkAssign.ui.filterFilter') }, el('option', { value: '', textContent: T('bulkAssign.ui.anyFilter') }));
    ui.tag = el('select', { onchange: renderList, title: T('bulkAssign.ui.tagFilter') }, el('option', { value: '', textContent: T('bulkAssign.ui.anyTag') }));
    ui.list = el('div', { className: 'list' });
    ui.intent = el('select', { onchange: renderGo, title: T('bulkAssign.ui.intentPick') }, el('option', { value: '', textContent: T('bulkAssign.ui.intentPick') }),
      ...Object.entries(INTENTS).map(([value, key]) => el('option', { value, textContent: T(key) })));
    ui.intentLabel = el('span');
    ui.intentRow = el('div', { className: 'field', hidden: true }, ui.intentLabel, ui.intent);
    ui.summary = el('div', { className: 'summary' });
    form = window.__tenantCompassAssignForm({ call: graph.call, el, builtIn: true, filters: true, onChange: renderGo });
    form.root.insertBefore(ui.intentRow, form.root.lastChild); // inside the assignment, before the scope tags: a sub-choice for the apps only
    ui.fill = el('i');
    ui.progress = el('div', { className: 'progress' }, ui.fill);
    ui.status = el('div', { className: 'status', textContent: lastStatus });
    ui.go = el('button', { className: 'act', disabled: true, textContent: T('bulkAssign.ui.go', { n: 0 }), onclick: askConfirm });
    const head = el('div', { className: 'head', title: T('bulkAssign.ui.drag') }, T('bulkAssign.ui.title'), el('span', { className: 'tools' }, ...(window.__tenantCompassPin ? [window.__tenantCompassPin('bulk-assign')] : []), el('button', { className: 'x', textContent: '×', title: T('bulkAssign.ui.close'), onclick: toggle })));
    panel = el('div', { className: 'panel' }, head, el('div', { className: 'bar' }, ui.tenant), el('div', { className: 'bar' }, ui.all, ui.search, ui.clear),
      el('div', { className: 'bar' }, ui.type, ui.os, ui.state), el('div', { className: 'bar' }, ui.group, ui.filter, ui.tag), ui.list, ui.summary, form.root, el('div', { className: 'foot' }, ui.progress, ui.status, ui.go));
    ui.root.append(panel);
    opened();
    if (window.__tenantCompassDrag) window.__tenantCompassDrag(panel, head, 'bulk-assign-panel');
    if (!running) graph.reset();
    const look = async () => {
      await graph.discover();
      const tenant = graph.tenantNow();
      if (!panel) return;
      ui.tenant.textContent = tenant ? [directoryName(), tenant.tid].filter(Boolean).join(' · ') : T('assignForm.noToken');
      if (tenant) { clearInterval(poll); if (!running) await load(); else renderList(); }
    };
    look();
    poll = setInterval(look, 2000); // the token shows up with the portal's next Graph call
  }

  function mount() {
    if (!document.body || document.getElementById('bulk-assign')) return;
    const host = el('div', { id: 'bulk-assign' });
    ui.root = host.attachShadow({ mode: 'closed' });
    ui.root.adoptedStyleSheets = [sheet];
    const fab = el('button', { className: 'fab', textContent: T('bulkAssign.ui.fab'), title: T('bulkAssign.ui.fabTitle'), onclick: toggle });
    ui.tip = el('div', { className: 'tip', hidden: true, role: 'tooltip' }); // outside the panel: not clipped by its scroll
    ui.root.append(fab, ui.tip);
    document.body.append(host);
    window.__tenantCompassLayer?.('bulk-assign', host);
    if (window.__tenantCompassDrag) window.__tenantCompassDrag(fab, fab, 'bulk-assign-fab');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();

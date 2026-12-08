// ISOLATED world, top frame of the portals. As-Built and Bulk Assignment run in the MAIN world, without chrome.storage:
// this script copies the ⚙ menu's delays (chrome.storage.sync `pace` = { asBuilt, bulkAssign }, seconds, 0 = instant)
// to <html data-tenant-compass-pace-as-built> and <html data-tenant-compass-pace-bulk-assign>. Registered by both
// features: Chrome runs the file once per frame. Live: a change applies without reloading.
(() => {
  const set = p => {
    const d = document.documentElement.dataset;
    d.tenantCompassPaceAsBuilt = String(Number(p && p.asBuilt) || 0);
    d.tenantCompassPaceBulkAssign = String(Number(p && p.bulkAssign) || 0);
  };
  chrome.storage.sync.get('pace').then(r => set(r.pace)).catch(() => {});
  chrome.storage.onChanged.addListener((c, area) => { if (area === 'sync' && c.pace) set(c.pace.newValue); });
})();

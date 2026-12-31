/* ACCESS PULSE matching core: unknown is never treated as a match. */
(() => {
  const definitions = [
    { id: "stepFree", label: "Stufenloser Zugang" },
    { id: "wheelchairToilet", label: "Rollstuhlgeeignete Toilette" },
    { id: "tactileInfo", label: "Taktile Informationen / Angebote zum Anfassen" },
    { id: "signLanguage", label: "Gebärdensprachliche Angebote (DGS)" },
    { id: "quietSpace", label: "Ruhiger Rückzugsort" }
  ];
  function evaluate(profile, facts) {
    const selected = definitions.filter(item => profile && profile[item.id] === true);
    const matched = selected.filter(item => facts && facts[item.id] === true);
    const notMet = selected.filter(item => facts && facts[item.id] === false);
    const unknown = selected.filter(item => !facts || facts[item.id] !== true && facts[item.id] !== false);
    return {
      total: selected.length,
      matched: matched.map(item => item.id),
      notMet: notMet.map(item => item.id),
      unknown: unknown.map(item => item.id),
      items: selected.map(item => ({
        id: item.id,
        label: item.label,
        status: facts && facts[item.id] === true ? "met" :
          facts && facts[item.id] === false ? "not-met" : "unknown"
      }))
    };
  }
  window.AccessPulseMatching = Object.freeze({ definitions, evaluate });
})();
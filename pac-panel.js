(function () {
  'use strict';

  const panel = document.getElementById('pacVisualNuevo');
  const search = document.getElementById('pacSearch');
  const area = document.getElementById('pacArea');
  const reset = document.getElementById('pacReset');
  const metrics = [...panel.querySelectorAll('[data-pac-status]')];
  const share = document.getElementById('pacShare');
  const shareBar = document.getElementById('pacShareBar');
  const count = document.getElementById('pacResultsCount');
  const empty = document.getElementById('pacEmpty');
  const results = document.getElementById('pacResultsList');
  const areaList = document.getElementById('pacAreasList');
  const percentage = new Intl.NumberFormat('es-PE', { style: 'percent', maximumFractionDigits: 1 });
  let status = '';
  let source;
  let records = [];

  function updateOverview() {
    source = data;
    const totals = { 'is-programmed': 0, 'is-unprogrammed': 0, 'is-unknown': 0 };
    const areas = new Map();

    records = source.map((record, index) => {
      const areaName = String(record.area ?? '').trim() || 'Sin área';
      const pac = window.sunPacClassify2026(record.pac);
      totals[pac.kind]++;
      areas.set(areaName, (areas.get(areaName) || 0) + 1);
      return {
        record, index, areaName, pac,
        searchText: norm([pac.label, record.pac, record.descripcion, record.procedimiento].join(' '))
      };
    });

    metrics.forEach(button => {
      button.querySelector('strong').textContent = totals[button.dataset.pacStatus] ?? records.length;
    });
    const total = records.length;
    share.textContent = total ? percentage.format(totals['is-programmed'] / total) + ' programados' : 'Sin registros';
    shareBar.innerHTML = total ? Object.entries(totals).map(([kind, value]) =>
      `<span class="${kind}" style="width:${100 * value / total}%"></span>`
    ).join('') : '';

    const selectedArea = area.value;
    const sortedAreas = [...areas].sort(([a], [b]) => a.localeCompare(b, 'es'));
    area.replaceChildren(new Option('Todas las áreas', ''), ...sortedAreas.map(([name]) => new Option(name, name)));
    area.value = areas.has(selectedArea) ? selectedArea : '';

    areaList.innerHTML = sortedAreas.sort(([, a], [, b]) => b - a).map(([name, value]) => `
      <button type="button" class="pac-area-button" data-pac-area="${esc(name)}" aria-pressed="false">
       <span>${esc(name)}</span><span class="pac-area-track" aria-hidden="true"><span style="width:${100 * value / total}%"></span></span>
       <strong>${value}</strong>
      </button>`).join('');
  }

  function renderResults() {
    const query = norm(search.value);
    const pacNumber = window.sunPacClassify2026(query).number;
    const terms = query.split(/\s+/).filter(Boolean);
    const selectedArea = area.value;
    const visible = records.filter(({ areaName, pac, searchText }) =>
      (!status || status === pac.kind) &&
      (!selectedArea || selectedArea === areaName) &&
      (pacNumber ? pac.number === pacNumber : terms.every(term => searchText.includes(term)))
    );

    for (const button of metrics) {
      button.setAttribute('aria-pressed', String(button.dataset.pacStatus === status));
    }
    for (const button of areaList.querySelectorAll('[data-pac-area]')) {
      button.setAttribute('aria-pressed', String(button.dataset.pacArea === selectedArea));
    }
    reset.disabled = !query && !selectedArea && !status;
    count.textContent = `${visible.length} de ${records.length} registros`;
    empty.hidden = visible.length > 0;
    results.innerHTML = visible.map(({ record, index, areaName }) => {
      const description = record.descripcion.trim() || 'Procedimiento sin descripción';
      const prep = /ACTUACIONES PREPARATORIAS|INTERACCION CON EL MERCADO|INDAGACION DE MERCADO|ACTOS PREPARATORIOS/
        .test(norm([record.estado, record.estadoNueva].join(' ')));
      return `
       <li>
        <div class="pac-record-main">
         <strong>${esc(description)}</strong>
         ${record.procedimiento ? `<p>${esc(record.procedimiento)}</p>` : ''}
         <div class="pac-record-meta">
          ${window.sunPacBadge2026(record.pac)}
          <p>${esc(areaName)}${record.especialista && record.especialista !== '-' ? ' · ' + esc(record.especialista) : ''}</p>
         </div>
        </div>
        <div class="pac-record-actions">
         <button type="button" data-pac-record="${index}" aria-label="Ver ficha de ${esc(description)}">Ver ficha</button>
         ${prep ? `<button type="button" data-pac-prep="${index}" aria-label="Ver actuaciones preparatorias de ${esc(description)}">Actuaciones preparatorias</button>` : ''}
        </div>
       </li>`;
    }).join('');
  }

  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if ('pacRecord' in button.dataset) {
      edit(Number(button.dataset.pacRecord));
      return;
    }
    if ('pacPrep' in button.dataset) {
      window.sunarpOpenFichaIntegral2026(Number(button.dataset.pacPrep));
      requestAnimationFrame(() => {
        document.querySelector('#insightDetail .sp-integral-section.process')?.scrollIntoView({ block: 'start' });
      });
      return;
    }
    if (button === reset) {
      search.value = '';
      area.value = '';
      status = '';
      search.focus();
    } else if ('pacStatus' in button.dataset) {
      status = button.dataset.pacStatus;
    } else if ('pacArea' in button.dataset) {
      area.value = area.value === button.dataset.pacArea ? '' : button.dataset.pacArea;
    } else {
      return;
    }
    renderResults();
  });

  search.addEventListener('input', renderResults);
  area.addEventListener('change', renderResults);

  function refresh() {
    if (document.body.dataset.sunPage !== 'pac' || source === data) return;
    updateOverview();
    renderResults();
  }
  window.addEventListener('sunarp:pagechange', refresh);
  refresh();
})();

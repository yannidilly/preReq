/* Ícones SVG em estilo cartoon: contorno escuro grosso, cores chapadas, brilho branco.
 * Uso:  PreReq.icon('lock')  ->  string <svg>
 *       <i data-icon="lock"></i> + PreReq.hidratarIcones()  ->  troca pelo <svg>
 */
(function () {
  const O = 'var(--outline)';
  const L = `stroke="${O}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
  const hl = d => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>`;

  const ICONES = {
    lock: `<path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>
      <path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="#c9ccdf" stroke-width="1.7" stroke-linecap="round"/>
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="3" fill="#8b90ad" ${L}/>${hl('M7.4 13.3h3.4')}
      <circle cx="12" cy="15.3" r="1.7" fill="${O}"/><path d="M12 15.6v2.3" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>`,
    star: `<path d="M12 2.8l2.8 5.9 6.4.9-4.7 4.5 1.2 6.4L12 17.4 6.3 20.5l1.2-6.4L2.8 9.6l6.4-.9z" fill="#f6c445" ${L}/>
      <circle cx="9.6" cy="9.4" r="1" fill="#fff" fill-opacity=".75"/>`,
    check: `<circle cx="12" cy="12" r="9.3" fill="#3ddc84" ${L}/>${hl('M6.6 8.6a6.5 6.5 0 0 1 3-2')}
      <path d="M7.6 12.4l3 3 5.8-6.4" fill="none" stroke="${O}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M7.6 12.4l3 3 5.8-6.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
    x: `<circle cx="12" cy="12" r="9.3" fill="#ff5d6c" ${L}/>${hl('M6.6 8.6a6.5 6.5 0 0 1 3-2')}
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>`,
    warn: `<path d="M12 3.4l10 17.1H2z" fill="#f6c445" ${L}/>
      <path d="M12 9.6v4.6" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.3" fill="${O}"/>`,
    cap: `<path d="M6 11.5v4.3c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.3l-6 3z" fill="#4aa8ff" ${L}/>
      <path d="M12 4.2L22 9l-10 4.8L2 9z" fill="#f6c445" ${L}/>${hl('M6.5 9l4-2')}
      <path d="M20.6 9.8v5.2" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/><circle cx="20.6" cy="16.2" r="1.3" fill="#ff5d6c" ${L}/>`,
    tree: `<path d="M12 7.5v4.5M12 12l-5.5 4.5M12 12l5.5 4.5" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>
      <path d="M12 7.5v4.5M12 12l-5.5 4.5M12 12l5.5 4.5" fill="none" stroke="#c9ccdf" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="12" cy="5.8" r="3.4" fill="#f6c445" ${L}/><circle cx="6" cy="18" r="3.2" fill="#3ddc84" ${L}/><circle cx="18" cy="18" r="3.2" fill="#4aa8ff" ${L}/>`,
    calendar: `<rect x="3" y="5" width="18" height="16" rx="3" fill="#e8eaff" ${L}/>
      <path d="M3 9.5V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v1.5z" fill="#ff5d6c" ${L}/>
      <path d="M8 3v3.6M16 3v3.6" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
      <g fill="#4aa8ff" stroke="${O}" stroke-width="1.2"><rect x="6.5" y="12" width="3" height="2.6" rx=".6"/><rect x="10.5" y="12" width="3" height="2.6" rx=".6"/><rect x="14.5" y="12" width="3" height="2.6" rx=".6"/><rect x="6.5" y="16" width="3" height="2.6" rx=".6"/><rect x="10.5" y="16" width="3" height="2.6" rx=".6"/></g>`,
    book: `<path d="M12 6.4C10 4.7 7 4.1 3.4 4.6v13.2c3.6-.5 6.6.1 8.6 1.8 2-1.7 5-2.3 8.6-1.8V4.6C17 4.1 14 4.7 12 6.4z" fill="#f4ecd0" ${L}/>
      <path d="M12 6.4v13.2" stroke="${O}" stroke-width="1.8"/><path d="M6 8.4c1.2 0 2.4.2 4 .8M6 11.6c1.2 0 2.4.2 4 .8" stroke="#b9a66a" stroke-width="1.4" stroke-linecap="round" fill="none"/>`,
    upload: `<rect x="4" y="17.5" width="16" height="3.8" rx="1.9" fill="#8b90ad" ${L}/>
      <path d="M12 2.8l7 7.2h-4.5v6h-5v-6H5z" fill="#f6c445" ${L}/>`,
    download: `<rect x="4" y="17.5" width="16" height="3.8" rx="1.9" fill="#8b90ad" ${L}/>
      <path d="M12 16.5L5 9.3h4.5v-6h5v6H19z" fill="#4aa8ff" ${L}/>`,
    copy: `<rect x="8.5" y="2.8" width="12" height="14" rx="2.4" fill="#c9ccdf" ${L}/>
      <rect x="3.5" y="7" width="12" height="14" rx="2.4" fill="#fff" ${L}/><path d="M6.5 11.5h6M6.5 15h6" stroke="#8b90ad" stroke-width="1.6" stroke-linecap="round"/>`,
    trash: `<path d="M9.4 6.4V4.9a1.4 1.4 0 0 1 1.4-1.4h2.4a1.4 1.4 0 0 1 1.4 1.4v1.5" fill="none" stroke="${O}" stroke-width="1.8"/>
      <path d="M5.8 7l1 12.2A2.2 2.2 0 0 0 9 21.2h6a2.2 2.2 0 0 0 2.2-2l1-12.2z" fill="#ff5d6c" ${L}/>
      <path d="M3.8 7h16.4" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/><path d="M3.8 7h16.4" stroke="#c9ccdf" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M10 10.5v6.2M14 10.5v6.2" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/>`,
    search: `<path d="M14.8 14.8L20.4 20.4" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/><path d="M14.8 14.8L20.4 20.4" stroke="#f6c445" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="10" cy="10" r="6.3" fill="#cfe7ff" ${L}/>${hl('M6.6 8.4a3.8 3.8 0 0 1 2.2-1.9')}`,
    reset: `<path d="M19.2 12a7.2 7.2 0 1 1-2.3-5.3" fill="none" stroke="${O}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M19.2 12a7.2 7.2 0 1 1-2.3-5.3" fill="none" stroke="#ff8a3d" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20.4 3.6v5.4h-5.4z" fill="#ff8a3d" ${L}/>`,
    home: `<path d="M3 11.4L12 3.6l9 7.8" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M3 11.4L12 3.6l9 7.8" fill="none" stroke="#ff5d6c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M5.4 10.6V20a1 1 0 0 0 1 1h11.2a1 1 0 0 0 1-1v-9.4L12 5z" fill="#f4ecd0" ${L}/>
      <rect x="9.8" y="13.6" width="4.4" height="7.4" rx="1" fill="#b9825a" ${L}/>`,
    eye: `<path d="M2.4 12S6 5.6 12 5.6 21.6 12 21.6 12 18 18.4 12 18.4 2.4 12 2.4 12z" fill="#fff" ${L}/>
      <circle cx="12" cy="12" r="3.6" fill="#4aa8ff" ${L}/><circle cx="12" cy="12" r="1.4" fill="${O}"/>`,
    sun: `<g stroke="${O}" stroke-width="3.6" stroke-linecap="round"><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M5.4 18.6l1.7-1.7M16.9 7.1l1.7-1.7"/></g>
      <g stroke="#f6c445" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M5.4 18.6l1.7-1.7M16.9 7.1l1.7-1.7"/></g>
      <circle cx="12" cy="12" r="4.6" fill="#f6c445" ${L}/>${hl('M9.4 10.2a3 3 0 0 1 1.6-1.4')}`,
    moon: `<path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z" fill="#c9ccf5" ${L}/>
      <circle cx="13.6" cy="14.4" r="1.2" fill="#8b90ad"/><circle cx="9.6" cy="10.6" r=".9" fill="#8b90ad"/>${hl('M6.4 8.4a6 6 0 0 1 2-2.8')}`,
    plus: `<circle cx="12" cy="12" r="9.3" fill="#3ddc84" ${L}/>
      <path d="M12 7.6v8.8M7.6 12h8.8" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/><path d="M12 7.6v8.8M7.6 12h8.8" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>`,
    edit: `<path d="M4 20l1-4.6L16.4 4a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L8.6 19z" fill="#f6c445" ${L}/>
      <path d="M14.6 5.8l3.6 3.6" stroke="${O}" stroke-width="1.8"/><path d="M4 20l1-4.6 3.6 3.6z" fill="#f4ecd0" ${L}/>`,
    building: `<rect x="4" y="3.5" width="16" height="17.5" rx="2" fill="#c9ccdf" ${L}/>
      <g fill="#4aa8ff" stroke="${O}" stroke-width="1.2"><rect x="7" y="6.5" width="3" height="3" rx=".5"/><rect x="14" y="6.5" width="3" height="3" rx=".5"/><rect x="7" y="11.5" width="3" height="3" rx=".5"/><rect x="14" y="11.5" width="3" height="3" rx=".5"/></g>
      <rect x="10" y="16" width="4" height="5" rx=".8" fill="#b9825a" ${L}/>`,
    /* Marca oficial do GitHub (Octicons "mark-github", licença MIT), monocromática: segue a cor do texto. */
    github: `<path fill="currentColor" d="M12 1C5.923 1 1 5.923 1 12c0 4.867 3.149 8.979 7.521 10.436.55.096.756-.233.756-.522 0-.262-.013-1.128-.013-2.049-2.764.509-3.479-.674-3.699-1.292-.124-.317-.66-1.293-1.127-1.554-.385-.207-.936-.715-.014-.729.866-.014 1.485.797 1.691 1.128.99 1.663 2.571 1.196 3.204.907.096-.715.385-1.196.701-1.471-2.448-.275-5.005-1.224-5.005-5.432 0-1.196.426-2.186 1.128-2.956-.111-.275-.496-1.402.11-2.915 0 0 .921-.288 3.024 1.128a10.193 10.193 0 0 1 2.75-.371c.936 0 1.871.123 2.75.371 2.104-1.43 3.025-1.128 3.025-1.128.605 1.513.221 2.64.111 2.915.701.77 1.127 1.747 1.127 2.956 0 4.222-2.571 5.157-5.019 5.432.399.344.743 1.004.743 2.035 0 1.471-.014 2.654-.014 3.025 0 .289.206.632.756.522C19.851 20.979 23 16.854 23 12c0-6.077-4.922-11-11-11Z"/>`,
    file: `<path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#e8eaff" ${L}/>
      <path d="M14 3v5h5" fill="#c9ccdf" ${L}/><path d="M8 13h8M8 16.6h6" stroke="#8b90ad" stroke-width="1.6" stroke-linecap="round"/>`,
  };

  function icon(nome, extra) {
    const c = ICONES[nome];
    if (!c) return '';
    return `<svg class="icon${extra ? ' ' + extra : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${c}</svg>`;
  }
  function hidratarIcones(raiz) {
    (raiz || document).querySelectorAll('[data-icon]').forEach(el => {
      el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon, el.dataset.iconClass));
      el.removeAttribute('data-icon');
    });
  }

  const P = (window.PreReq = window.PreReq || {});
  P.icon = icon;
  P.hidratarIcones = hidratarIcones;
})();

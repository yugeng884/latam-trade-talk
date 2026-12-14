(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const chart = document.querySelector('.report');
  if (chart && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      if (!reduce.matches) chart.classList.add('cloud-chart');
      io.disconnect();
    }, {threshold: .25});
    io.observe(chart);
  }
  // Keep the light in card coordinates without replacing magnetic transforms.
  const attach = card => {
    if (card.classList.contains('cloud-halo')) return;
    card.classList.add('cloud-halo');
    let frame;
    card.addEventListener('pointermove', e => {
      if (reduce.matches || e.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX-r.left}px`);
        card.style.setProperty('--my', `${e.clientY-r.top}px`);
      });
    }, {passive:true});
  };
  document.querySelectorAll('#how ol>li,.grid3 .card,.stat,.bw-workspace,.sample,#screen-input .panel:has(#src)').forEach(attach);
  const replies = document.querySelector('#cards');
  if (replies) {
    const refresh = () => replies.querySelectorAll('.card').forEach(attach);
    refresh();
    new MutationObserver(refresh).observe(replies, {childList:true});
  }
  // Separate overlay keeps button text, SVGs and event targets untouched.
  document.addEventListener('pointerdown', e => {
    if (reduce.matches || !e.isPrimary || e.button !== 0) return;
    const el = e.target.closest('button,.btn,.cta-pill,.btn-primary,.pitch a,.nav-pill');
    if (!el || el.matches(':disabled,[aria-disabled=true]')) return;
    const {left,top,width,height} = el.getBoundingClientRect();
    const radius = Math.hypot(width,height);
    const box = document.createElement('div');
    box.className = 'cloud-wave'; box.setAttribute('aria-hidden','true');
    box.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;border-radius:${getComputedStyle(el).borderRadius}`;
    const wave = document.createElement('i');
    wave.style.cssText = `left:${e.clientX-left-radius}px;top:${e.clientY-top-radius}px;width:${2*radius}px;height:${2*radius}px`;
    box.append(wave);document.body.append(box);
    setTimeout(() => box.remove(),450);
  }, {capture:true,passive:true});
})();

// Preview: faixa "Ofertas ativas" na página de Serviços.
// Não guarda nenhum preço: lê SERVICES e priceHTML() do catálogo, então mostra só os serviços
// que o catálogo já exibe com "De/Por". O desconto é calculado desses dois números.
(()=>{
  if(typeof SERVICES==='undefined'||typeof priceHTML!=='function')return;
  const filtersWrap=document.querySelector('.filters-wrap');
  if(!filtersWrap||document.querySelector('.ms-ofertas'))return;
  const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const parseBRL=t=>{const m=String(t).match(/R\$\s*([\d.]+(?:,\d{1,2})?)/);return m?Number(m[1].replace(/\./g,'').replace(',','.')):NaN};
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const tmp=document.createElement('div');
  const offers=[];
  SERVICES.forEach((s,i)=>{
    tmp.innerHTML=priceHTML(s);
    const old=tmp.querySelector('s');
    if(!old)return;
    const de=parseBRL(old.textContent),por=Number(s[2]);
    if(!(de>por&&por>0))return;
    const exact=/Por:\s*R\$/.test(tmp.querySelector('.promo')?.textContent||'');
    offers.push({i,cat:s[0],name:s[1],de,por,exact,off:Math.round((1-por/de)*100)});
  });
  if(!offers.length)return;
  // uma oferta por especialidade: o serviço de menor valor de cada uma, na ordem do catálogo
  const byCat=new Map();
  offers.forEach(o=>{const cur=byCat.get(o.cat);if(!cur||o.por<cur.por)byCat.set(o.cat,o);});
  const picks=[...byCat.values()];

  const ticket=(o,clone)=>`<article class="ms-oferta"${clone?' data-clone aria-hidden="true"':''}>
    <div class="ms-oferta__top"><span class="ms-oferta__cat">${esc(o.cat)}</span><span class="ms-oferta__badge">−${o.off}%</span></div>
    <div><h3 class="ms-oferta__name">${esc(o.name)}</h3>
    <p class="ms-oferta__prices"><s>De ${brl(o.de)}</s><strong>${o.exact?'':'a partir de '}${brl(o.por)}</strong></p></div>
    <button type="button" class="ms-oferta__add" data-oferta-add="${o.i}"${clone?' tabindex="-1"':''}>Adicionar ao orçamento</button>
  </article>`;

  const sec=document.createElement('section');
  sec.className='ms-ofertas';
  sec.setAttribute('aria-labelledby','ms-ofertas-titulo');
  sec.innerHTML=`<div class="ms-ofertas__box">
    <div class="ms-ofertas__intro">
      <span class="ms-ofertas__kicker">Ofertas ativas</span>
      <h2 class="ms-ofertas__title" id="ms-ofertas-titulo">${picks.length} especialidades com desconto</h2>
      <p class="ms-ofertas__note">O menor valor de cada especialidade, direto do catálogo. O orçamento já usa o preço com desconto.</p>
    </div>
    <div class="ms-ofertas__viewport"><div class="ms-ofertas__track">${picks.map(o=>ticket(o,false)).join('')}${picks.map(o=>ticket(o,true)).join('')}</div></div>
  </div>`;
  sec.querySelector('.ms-ofertas__track').style.setProperty('--ms-ofertas-dur',Math.max(30,picks.length*5)+'s');
  filtersWrap.before(sec);

  sec.addEventListener('click',e=>{
    const b=e.target.closest('[data-oferta-add]');
    if(!b)return;
    const i=b.dataset.ofertaAdd;
    // usa o mesmo botão do card do catálogo, para manter uma única lógica de carrinho
    const native=document.querySelector(`#catalog [data-add="${i}"]`);
    if(native){native.click();return;}
    if(typeof cart!=='undefined'&&typeof renderCart==='function'&&typeof openDrawer==='function'){
      const s=SERVICES[+i],existing=cart.find(x=>x.n===s[1]);
      existing?existing.q++:cart.push({c:s[0],n:s[1],p:s[2],q:1,exact:s[0]==='E-commerce'});
      renderCart();openDrawer();
    }
  });
})();

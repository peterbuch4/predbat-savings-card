/* Predbat Savings Card — v1.0.0 — MIT */
(() => {
  const TAG = 'predbat-savings-card';
  const FIELDS = {
    total_predbat: 'savings_total_predbat',
    total_pvbat: 'savings_total_pvbat',
    total_actual: 'savings_total_actual',
    yesterday_predbat: 'savings_yesterday_predbat',
    yesterday_pvbat: 'savings_yesterday_pvbat'
  };
  const labels = {
    total_predbat: 'Total Predbat savings', total_pvbat: 'Total system savings',
    total_actual: 'Actual total energy cost', yesterday_predbat: 'Yesterday Predbat savings',
    yesterday_pvbat: 'Yesterday system savings'
  };
  const defaults = {title:'Predbat Savings',currency:'auto',show_history:true,show_details:true,show_comparison:true};
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = v => v === null || v === undefined || (typeof v !== 'number' && typeof v !== 'string') || String(v).trim()==='' || !Number.isFinite(Number(v)) ? null : Number(v);
  // Predbat publishes financial states in minor currency units, irrespective of label.
  const minor = s => num(s?.state);
  const attr = (s,k) => num(s?.attributes?.[k]);
  const date = v => {
    const d=String(v||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;
    const t=new Date(d+'T00:00:00Z');
    return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===d?d:null;
  };
  const dayBefore = (d,n) => {const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()-n);return t.toISOString().slice(0,10)};
  const money = (n,c='GBP') => {
    if(n===null || !Number.isFinite(n)) return '—';
    try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c,minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100)}
    catch{return (n/100).toFixed(2)+' '+c}
  };
  const dateLabel=(d,year=false)=>{
    if(!d)return 'Unknown';
    return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',...(year?{year:'numeric'}:{}),timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
  };
  const tickMoney=(v,c)=>{
    try{return new Intl.NumberFormat('en-GB',{style:'currency',currency:c,notation:Math.abs(v)>=100000?'compact':'standard',minimumFractionDigits:0,maximumFractionDigits:Math.abs(v)>=100000?1:2}).format(v/100)}
    catch{return money(v,c)}
  };
  function chartModel(records,range,start,end){
    if(!start||!end)return {points:[],partial:true};
    const lifetime=range==='lifetime';
    const target=lifetime?start:dayBefore(end,range);
    const source=records.filter(p=>p.d>=target&&p.d<=end&&Number.isFinite(p.v));
    const partial=source.length===0||source[0].d!==target;
    const base=lifetime?0:source[0]?.v;
    return {points:source.map(p=>({d:p.d,t:Date.parse(p.d),v:p.v-base})),partial,lifetime,target};
  }
  function resolve(states,cfg){
    const prefixes = Object.keys(states).filter(k=>k.endsWith('.'+FIELDS.total_predbat)).map(k=>k.split('.')[0]);
    const prefix = cfg.prefix || (prefixes.includes('predbat')?'predbat':prefixes.length===1?prefixes[0]:'predbat');
    return Object.fromEntries(Object.entries(FIELDS).map(([k,suffix])=>[k,cfg[k]||prefix+'.'+suffix]));
  }
  function delta(current,history,days){
    const end=date(current?.attributes?.last_updated), start=date(current?.attributes?.start_date), value=minor(current);
    if(!end||!start||value===null)return null;
    const target=dayBefore(end,days);
    if(target<start)return null;
    const previous=history.filter(s=>date(s?.attributes?.last_updated)===target && date(s?.attributes?.start_date)===start && minor(s)!==null).at(-1);
    return previous ? value-minor(previous) : null;
  }
  const styles=`
    :host{display:block;min-width:0}.pb { box-sizing:border-box;width:100%;min-width:0;color:#f3f7fa;background:radial-gradient(circle at top left,rgba(38,198,218,.07) 0%,transparent 40%),linear-gradient(120deg,#15191f,#101318);border:1px solid rgba(38,198,218,.43);border-top:3px solid rgba(38,198,218,.78);border-radius:18px;padding:16px;box-shadow:0 0 18px rgba(38,198,218,.09);font-family:inherit;container-type:inline-size;--primary-text-color:#f3f7fa;--secondary-text-color:#b0bec6;--divider-color:#29444b;--primary-color:#26c6da;}
    *{box-sizing:border-box} .head{display:flex;align-items:center;gap:8px;margin-bottom:14px}.head ha-icon{color:var(--ps-accent,#28b7ab)}h2{font-size:17px;font-weight:650;margin:0;line-height:1.3}
    .hero{border:1px solid #29444b;background:#13171c;border-radius:13px;padding:14px;margin-bottom:10px}
    .label{font-size:12px;color:var(--secondary-text-color);line-height:1.4}.hero .value{font-size:32px;font-weight:750;line-height:1.2;color:var(--ps-accent,#28b7ab);margin:4px 0}.value{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;line-height:1.3}
    .negative{color:var(--error-color,#e06c75)!important}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tile{min-width:0;border:1px solid #29444b;background:#191e24;border-radius:12px;padding:10px}.tile .value{margin-top:5px}
    .section{font-size:12px;font-weight:650;margin:15px 0 7px}.history{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.history .tile{padding:9px 6px}.history .value{font-size:16px}.history .history-empty{font-size:11px;font-weight:500;color:var(--secondary-text-color);line-height:1.35;margin-top:5px}.small{font-size:11px;color:var(--secondary-text-color);line-height:1.45;margin:7px 0 0}.detail{margin-top:11px;border-top:1px solid var(--divider-color);padding-top:9px}summary{cursor:pointer;font-size:12px;color:var(--primary-text-color);font-weight:600;min-height:28px;display:list-item;line-height:28px}.row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:6px 0;font-size:12px}.row b{font-variant-numeric:tabular-nums;white-space:nowrap}a{color:var(--primary-color)}.warn{border-left:3px solid var(--warning-color,#e3a23b);padding-left:8px}.period-label{font-size:11px;color:var(--secondary-text-color)} .ranges{display:flex;justify-content:flex-end;gap:6px;margin-top:8px;flex-wrap:wrap}.ranges button{font:inherit;font-size:12px;color:var(--primary-text-color);border:1px solid var(--divider-color);border-radius:6px;padding:5px 9px;background:none;cursor:pointer}.ranges button[aria-pressed=true]{color:var(--ps-accent,#28b7ab);border-color:var(--ps-accent,#28b7ab)}.trend{display:block;width:100%;height:auto;margin-top:6px;overflow:visible}.axis-label{font-size:10px;fill:var(--secondary-text-color);font-family:inherit}.chart-note{margin-top:3px}.bar{height:6px;background:var(--divider-color);border-radius:6px;overflow:hidden}.bar span{display:block;height:100%;border-radius:6px} 
    @media(max-width:350px){.pb{padding:11px}.value{font-size:17px}.hero .value{font-size:27px}.history .value{font-size:14px}}
  `;
  class PredbatSavingsCard extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});this._history=new Map();this._signature='';this._range=30;}
    static getStubConfig(){return {...defaults};}
    static getConfigElement(){return document.createElement('predbat-savings-card-editor');}
    getCardSize(){return this._config?.show_history===false?4:5;}
    getGridOptions(){return {columns:12,rows:'auto',min_columns:6};}
    setConfig(config){
      if(!config || typeof config!=='object')throw new Error('Invalid card configuration');
      this._config={...defaults,...config};this._signature='';this._render();
    }
    set hass(hass){this._hass=hass;this._render();}
    _render(){
      if(!this._config||!this._hass)return;
      const cfg=this._config, ids=resolve(this._hass.states,cfg), s=Object.fromEntries(Object.entries(ids).map(([k,id])=>[k,this._hass.states[id]]));
      const total=s.total_predbat, y=s.yesterday_predbat, pv=s.yesterday_pvbat, curr=cfg.currency==='auto'?(y?.attributes?.json?.currency_code||'GBP'):cfg.currency;
      const real=attr(y,'saving_real'), adjusted=attr(y,'saving_adjusted') ?? minor(y);
      const systemReal=attr(pv,'saving_real'),systemAdjusted=attr(pv,'saving_adjusted')??minor(pv);
      const start=date(total?.attributes?.start_date), end=date(total?.attributes?.last_updated);
      const elapsed=start&&end?(Date.parse(end)-Date.parse(start))/86400000:0;
      const average=elapsed>0&&minor(total)!==null?minor(total)/elapsed:null;
      const key=JSON.stringify([ids.total_predbat,start,end,minor(total)]);
      const hist=this._history.get(key);
      const signature=JSON.stringify([cfg,ids,Object.values(s).map(x=>[x?.state,x?.attributes?.start_date,x?.attributes?.last_updated,x?.attributes?.saving_real,x?.attributes?.saving_adjusted,x?.attributes?.actual_cost_real,x?.attributes?.predicted_cost_real,x?.attributes?.json?.currency_code]),hist?.status,hist?.values,this._range]);
      if(signature===this._signature)return;this._signature=signature;
      const fmt=n=>esc(money(n,curr)), value=n=>`<div class="value ${n!==null&&n<0?'negative':''}">${fmt(n)}</div>`;
      const tile=(label,n,sub='')=>`<div class="tile"><div class="label">${esc(label)}</div>${value(n)}${sub?`<div class="small">${esc(sub)}</div>`:''}</div>`;
      const row=(label,n)=>`<div class="row"><span>${esc(label)}</span><b>${fmt(n)}</b></div>`;
      const open=this.shadowRoot.querySelector('details')?.open;
      const missing=Object.entries(s).filter(([,v])=>minor(v)===null).map(([k])=>labels[k]);
      const series=chartModel(hist?.points||[],this._range,start,end),pts=series.points;
      let chart='';
      const chartStatus=hist?.status==='loading'?'Loading recorded history…':hist?.status==='error'?'Unable to retrieve history. Check Recorder access.':'Insufficient recorded history to draw a trend.';
      if(pts.length>=2){
        const rawLo=Math.min(0,...pts.map(p=>p.v)),rawHi=Math.max(0,...pts.map(p=>p.v));
        const stepBase=(rawHi-rawLo||100)/3;
        const pow=10**Math.floor(Math.log10(stepBase)),step=[1,2,2.5,5,10].map(n=>n*pow).find(n=>n>=stepBase)||stepBase;
        const lo=Math.floor(rawLo/step)*step,hi=Math.max(lo+step,Math.ceil(rawHi/step)*step);
        const X0=62,X1=348,Y0=8,Y1=120;
        const duration=pts.at(-1).t-pts[0].t||1;
        const x=t=>X0+(t-pts[0].t)/duration*(X1-X0),yy=v=>Y1-(v-lo)/(hi-lo)*(Y1-Y0);
        const path=pts.map((p,i)=>(i?'L':'M')+x(p.t).toFixed(2)+' '+yy(p.v).toFixed(2)).join(' ');
        const ticks=[...new Set([lo,(lo+hi)/2,hi])];
        const guides=ticks.map(v=>`<line x1="${X0}" x2="${X1}" y1="${yy(v)}" y2="${yy(v)}" stroke="#29444b" stroke-dasharray="3 4"/><text class="axis-label" x="${X0-6}" y="${yy(v)+3}" text-anchor="end">${esc(tickMoney(v,curr))}</text>`).join('');
        const first=pts[0],last=pts.at(-1);
        const middle=pts[Math.floor(pts.length/2)];
        const midLabel=duration>8*86400000&&middle.t!==first.t&&middle.t!==last.t?`<text class="axis-label" x="${x(middle.t)}" y="139" text-anchor="middle">${esc(dateLabel(middle.d))}</text>`:'';
        chart=`<svg class="trend" viewBox="0 0 358 148" role="img" aria-label="${series.lifetime?'Recorded cumulative Predbat savings':'Change in recorded Predbat savings'}">${guides}<line x1="${X0}" x2="${X1}" y1="${yy(0)}" y2="${yy(0)}" stroke="#51636b" stroke-dasharray="4 4"/><path d="${path}" stroke="var(--ps-accent,#28b7ab)" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(last.t)}" cy="${yy(last.v)}" r="2.8" fill="var(--ps-accent,#28b7ab)"/><text class="axis-label" x="${X0}" y="139">${esc(dateLabel(first.d))}</text>${midLabel}<text class="axis-label" x="${X1}" y="139" text-anchor="end">${esc(dateLabel(last.d))}</text></svg>
        <p class="small chart-note">${series.lifetime?'Total tracked: '+fmt(minor(total)):'Recorded change: '+fmt(last.v)} · ${esc(dateLabel(first.d,true))} – ${esc(dateLabel(last.d,true))}${series.partial?' · Partial history':''}</p>
        ${series.lifetime&&series.partial?'<p class="small">The total includes earlier savings; the graph shows only dates still available in Recorder.</p>':''}`;
      }
      const buttons=[7,30,365,'lifetime'].map(n=>`<button data-range="${n}" aria-pressed="${n===this._range}">${n==='lifetime'?'Lifetime':n===365?'1Y':n+'D'}</button>`).join('');
      const periodTile=(n,i)=>{
        const v=hist?.values?.[i]??null;
        const status=hist?.status==='loading'?'Loading…':hist?.status==='error'?'History unavailable':'Insufficient history';
        return `<div class="tile"><div class="label">${['7 days','30 days','1 year'][i]}</div>${v===null?`<div class="history-empty">${esc(status)}</div>`:value(v)}</div>`;
      };
      const costs=[['Without PV/battery',attr(pv,'predicted_cost_real')],['Without Predbat',attr(y,'predicted_cost_real')],['Actual cost',attr(y,'actual_cost_real')]];
      const costScale=Math.max(1,...costs.map(([,v])=>Math.abs(v??0)));
      const comparison=cfg.show_comparison===false?'':`<div class="section">Yesterday’s energy costs</div>${costs.map(([label,v])=>row(label,v)+(v===null?'':`<div class="bar"><span style="width:${Math.abs(v)/costScale*100}%;background:${v<0?'var(--error-color,#e06c75)':'var(--ps-accent,#28b7ab)'}"></span></div>`)).join('')}<p class="small">Alternative costs are simulations; bars show absolute magnitude, with signed amounts above.</p>`;
      const history=cfg.show_history===false?'':`<div class="section">Predbat savings by period</div><div class="history">${[7,30,365].map((n,i)=>periodTile(n,i)).join('')}</div>
        <p class="small">${hist?.status==='loading'?'Loading recorded totals…':hist?.status==='error'?'History unavailable. Check Recorder access.':'Periods end on the latest completed savings update. Full periods need matching Recorder data.'}</p><div class="ranges">${buttons}</div>${chart||`<p class="small">${esc(chartStatus)}</p>`}`;
      this.shadowRoot.innerHTML=`<style>${styles}</style><div class="pb">
        <div class="head"><ha-icon icon="mdi:cash-check"></ha-icon><h2>${esc(cfg.title)}</h2></div>
        <div class="hero"><div class="label">Total Predbat savings</div>${value(minor(total))}<div class="label">Extra savings vs basic battery scheduling</div><div class="small">${start?'Tracking began '+esc(dateLabel(start,true)):'Tracking start unavailable'}${elapsed>0?' · '+elapsed+' days tracked':''}${end?' · Updated '+esc(dateLabel(end)):''}</div></div>
        <div class="grid">${tile('Yesterday · real',real,'Matches total Predbat savings')}${tile('Yesterday · adjusted',adjusted,'Includes battery value')}${tile('Total solar + battery savings',minor(s.total_pvbat),'Reported vs no solar or battery')}${tile('Actual total energy cost',minor(s.total_actual),'Predbat recorded cost')}${tile('Average daily saving',average,'Since tracking began')}${tile('Yesterday system · adjusted',systemAdjusted,systemReal===null?'Includes battery value':'Real: '+money(systemReal,curr))}</div>
        ${comparison}
        ${history}
        ${missing.length?`<p class="small warn">Unavailable: ${esc(missing.join(', '))}. Check Predbat savings calculation and entities.</p>`:''}
        ${cfg.show_details===false?'':`<details class="detail" ${open?'open':''}><summary>How savings are calculated</summary>
          ${row('Yesterday without Predbat',attr(y,'predicted_cost_real'))}${row('Yesterday actual cost',attr(y,'actual_cost_real'))}${row('Yesterday system · real',systemReal)}
          ${row('Yesterday system · adjusted',systemAdjusted)}
          <p class="small">Predbat’s default comparison already includes charging at the cheapest import rate. Your configuration can change this baseline. Total system savings compares against no PV/battery and includes the Predbat benefit; do not add the two totals.</p>
          <p class="small">Total Predbat savings accumulate real daily savings from the tracking start date. Adjusted daily figures account for remaining battery value. The lifetime graph displays actual cumulative snapshots, not estimated missing history. Negative savings can occur. These are Predbat modelled figures, not a supplier bill.</p>
          <p class="small"><a href="https://springfall2008.github.io/batpred/output-data/#cost-saving-data" target="_blank" rel="noopener noreferrer">Predbat documentation</a></p></details>`}
      </div>`;
      this.shadowRoot.querySelectorAll('button[data-range]').forEach(b=>b.onclick=()=>{this._range=b.dataset.range==='lifetime'?'lifetime':Number(b.dataset.range);this._signature='';this._render()});
      if(cfg.show_history!==false && !hist && start && end && minor(total)!==null)this._loadHistory(key,ids.total_predbat,total);
    }
    async _loadHistory(key,id,current){
      this._history.set(key,{status:'loading',values:[null,null,null]});this._signature='';this._render();
      try{
        const end=date(current.attributes.last_updated), start=date(current.attributes.start_date);
        const earliest=start;
        let values=[null,null,null],points=[];
        if(earliest<=end){
          // Query only this cumulative entity. Exact Predbat update-day matching prevents
          // a clipped recorder period or reset from masquerading as a full period.
          const from=dayBefore(earliest,1)+'T00:00:00Z';
          const result=await this._hass.callApi('GET','history/period/'+encodeURIComponent(from)+'?filter_entity_id='+encodeURIComponent(id)+'&end_time='+encodeURIComponent(new Date().toISOString())+'&significant_changes_only=0');
          if(!Array.isArray(result))throw new Error('Unexpected history response');
          const series=result.find(a=>Array.isArray(a)&&a.some(s=>s.entity_id===id))||result[0]||[];
          if(!Array.isArray(series))throw new Error('Unexpected history series');
          values=[7,30,365].map(n=>delta(current,series,n));
          const byDay=new Map();
          for(const row of [...series,current]){
            const d=date(row?.attributes?.last_updated),v=minor(row);
            if(d&&d>=start&&d<=end&&date(row?.attributes?.start_date)===start&&v!==null)byDay.set(d,v);
          }
          points=Array.from(byDay,([d,v])=>({d,v})).sort((a,b)=>a.d.localeCompare(b.d));
        }
        this._history.set(key,{status:'ready',values,points});
      }catch{this._history.set(key,{status:'error',values:[null,null,null]});}
      // Keep cache bounded for long-running dashboards.
      while(this._history.size>5)this._history.delete(this._history.keys().next().value);
      this._signature='';this._render();
    }
  }
  class PredbatSavingsEditor extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});}
    setConfig(c){this._config={...defaults,...c};this._render();}
    set hass(h){this._hass=h;if(!this.shadowRoot.firstChild)this._render();}
    _render(){
      if(!this._config)return;
      const c=this._config;
      this.shadowRoot.innerHTML=`<style>:host{display:block}.fields{display:grid;gap:12px}label{display:grid;gap:5px;font-size:13px;color:var(--primary-text-color)}input:not([type=checkbox]){width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--divider-color);border-radius:6px;background:var(--card-background-color);color:var(--primary-text-color);font:inherit}.check{display:flex;align-items:center;gap:8px}summary{cursor:pointer;margin:8px 0}p{font-size:12px;color:var(--secondary-text-color)}</style><div class="fields">
      <label>Title<input data-k="title" value="${esc(c.title)}"></label>
      <label>Currency (auto or ISO code)<input data-k="currency" maxlength="4" value="${esc(c.currency)}"></label>
      <label class="check"><input type="checkbox" data-k="show_history" ${c.show_history?'checked':''}>Show history periods and graph</label>
      <label class="check"><input type="checkbox" data-k="show_comparison" ${c.show_comparison?'checked':''}>Show cost comparison</label>
      <label class="check"><input type="checkbox" data-k="show_details" ${c.show_details?'checked':''}>Show calculation details</label>
      <details><summary>Advanced entity overrides</summary><p>Leave blank to detect standard Predbat entities automatically.</p>
      <label>Entity prefix<input data-k="prefix" placeholder="predbat" value="${esc(c.prefix||'')}"></label>
      ${Object.entries(FIELDS).map(([k,s])=>`<label>${esc(labels[k])}<input data-k="${k}" placeholder="predbat.${s}" value="${esc(c[k]||'')}"></label>`).join('')}</details></div>`;
      this.shadowRoot.querySelectorAll('input').forEach(el=>el.addEventListener('change',()=>{
        const k=el.dataset.k,n={...this._config};let v=el.type==='checkbox'?el.checked:el.value.trim();
        if(k==='currency')v=v.toLowerCase()==='auto'?'auto':v.toUpperCase();
        if(v===''&&k!=='title')delete n[k];else n[k]=v;
        this._config=n;this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:n},bubbles:true,composed:true}));
      }));
    }
  }
  if(!customElements.get(TAG))customElements.define(TAG,PredbatSavingsCard);
  if(!customElements.get(TAG+'-editor'))customElements.define(TAG+'-editor',PredbatSavingsEditor);
  window.customCards=window.customCards||[];
  if(!window.customCards.some(c=>c.type===TAG))window.customCards.push({type:TAG,name:'Predbat Savings Card',description:'Predbat optimisation savings, total system savings and recorded history.',preview:true});
  // Expose pure helpers only to the Node test harness.
  if(typeof module!=='undefined'&&module.exports)module.exports={num,minor,attr,date,dayBefore,money,resolve,delta,chartModel};
})();

import{a as P}from"./chunk-32KGU7SY.js";import{Aa as z,Ba as C,Ca as p,Fa as U,M as b,S as x,V as y,X as w,a as g,b as i,d as l,e as f,f as u,g as h,h as c,ja as v,ka as k,ta as $}from"./chunk-FBY24VTA.js";import{c as o}from"./chunk-IVEXL4N6.js";var a=class extends f{constructor(){super(...arguments);this.hasPanel=!0;this.away=!1;this.timer=0;this.onVisible=()=>!document.hidden&&this.refresh()}connectedCallback(){super.connectedCallback(),document.addEventListener("visibilitychange",this.onVisible),this.timer=window.setInterval(()=>this.refresh(),6e5),this.refresh()}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("visibilitychange",this.onVisible),clearInterval(this.timer)}async firstUpdated(){let t=this.config,n=x(this.hass);this.away=t.latitude!=null&&t.longitude!=null,this.place=this.away?{name:t.name??"Elsewhere",latitude:t.latitude,longitude:t.longitude,elevation:0,timeZone:t.time_zone??await U(t.latitude,t.longitude)}:n,this.refresh();try{this.hasPanel=(await w(this.hass)).panel}catch{}}refresh(){if(!this.place||document.hidden)return;let t=new Date,n=b(t,this.place);if(+n.start!=+(this.night?.start??0)){this.night=n;let s=Math.min(90,Math.max(1,this.config.days??60));this.events=C(n,this.place,{from:t<n.start?t:n.start,days:s,nights:s,soonest:!0,max:Math.max(1,this.config.count??5)})}this.requestUpdate()}render(){if(!this.events)return i`<div class="card"></div>`;let t=y(this.hass,this.place.timeZone),n=new Date,s=e=>{let r=+e.date==+this.night.start?0:z(n,e.date,t.timeZone),T=e.at&&e.date===e.at&&+e.at<+this.night.start,j=r>1?k(e.date,t):r===1?"Tomorrow":e.timed||T?"Today":"Tonight",d=[e.timed&&v(e.date,t),e.note].filter(Boolean).join(". "),m=i`<span class="when">${j}${r>1?i`<small>in ${r} days</small>`:l}</span>
        <span class="what"><b>${e.title}</b>${d?i`<small>${$(d)}</small>`:l}</span>`;return i`<li>${this.hasPanel?i`<button class="row" @click=${()=>p({event:e,place:this.away?this.place:void 0})}>${m}</button>`:i`<div class="row">${m}</div>`}</li>`};return i`<div class="card">
      <h2>${this.config.name??"Coming up in the sky"}</h2>
      ${this.events.length?i`<ul>${this.events.map(s)}</ul>`:i`<p class="none">Nothing out of the ordinary for now. The stars are still there.</p>`}
      ${this.hasPanel?i`<button class="tour" @click=${()=>p({tour:!0,place:this.away?this.place:void 0})}>${P.play}Start tonight’s tour</button>`:l}
    </div>`}};a.styles=g`
    :host { display: block; container-type: inline-size; min-height: 100%; }
    .card {
      box-sizing: border-box; min-height: 100%; padding: 16px 10px 10px; color: #f4f6fd;
      font: 400 15px/1.35 Geist, system-ui, sans-serif; font-variant-numeric: tabular-nums;
    }
    h2 { margin: 0 8px 6px; font-size: 18px; font-weight: 560; letter-spacing: -.015em; line-height: 1.25; }
    ul { list-style: none; margin: 0; padding: 0; }
    li + li { border-top: 1px solid rgba(255,255,255,.1); }
    .row { display: grid; grid-template-columns: 88px 1fr; gap: 2px 12px; align-items: center; width: 100%; box-sizing: border-box; min-height: 56px; padding: 9px 8px; border: 0; border-radius: 14px; background: none; color: inherit; font: inherit; text-align: left; }
    button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
    button.row:hover { background: rgba(255,255,255,.08); }
    :focus-visible { outline: 2px solid #ffc6c2; outline-offset: -2px; }
    .when { color: #ffc6c2; font-size: 14px; font-weight: 500; white-space: nowrap; }
    .when small { display: block; font-weight: 400; }
    .what b { display: block; font-weight: 540; }
    small { font-size: 14px; color: rgba(226,232,250,.76); }
    .none { padding: 6px 8px 14px; margin: 0; color: rgba(226,232,250,.76); }
    .tour { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 46px; margin-top: 8px; border: 0; border-radius: 999px; background: rgba(255,255,255,.12); box-shadow: inset 0 1px 0 rgba(255,255,255,.2); color: inherit; font: inherit; font-weight: 540; }
    .tour:hover { background: rgba(255,255,255,.2); }
    .tour svg { width: 18px; height: 18px; color: #ffc6c2; }
    @container (max-width: 330px) {
      .row { grid-template-columns: 1fr; }
      .when { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 10px; }
    }
  `,o([h({attribute:!1,hasChanged:()=>!1})],a.prototype,"hass",2),o([h({attribute:!1})],a.prototype,"config",2),o([c()],a.prototype,"events",2),o([c()],a.prototype,"hasPanel",2),a=o([u("roofless-events-view")],a);export{a as EventsView};

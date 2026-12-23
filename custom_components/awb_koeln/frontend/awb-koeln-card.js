const tag="awb-koeln-card", bins=["Restmüll","Bio","Papier","Wertstoff"], colors=["#777e87","#995c32","#2981d6","#f4bf19"];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso=d=>d.toISOString().slice(0,10), date=s=>new Date(s+"T00:00:00Z"), add=(s,n)=>iso(new Date(+date(s)+86400000*n));
const fmt=(s,options={day:"2-digit",month:"2-digit"})=>date(s).toLocaleDateString("de-DE",{...options,timeZone:"UTC"});
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin"}).format(new Date());
const calendars=h=>Object.keys(h?.states||{}).filter(id=>id.startsWith("calendar.")&&(id.includes("awb_")||h.entities?.[id]?.platform==="awb_koeln"));
const name=id=>id?.split(".")[1]?.replace(/_abfuhrkalender$/,"");
const sensor=id=>"sensor."+name(id)+"_nachste_abholung";
const defaults=h=>({calendar:calendars(h)[0]||"",title:"AWB Köln",count:5});
const bin=i=>`<svg aria-hidden="true" viewBox="0 0 40 48" style="color:${colors[i]||"#47a592"}" width="32" height="39">
<g fill="currentColor"><path d="M5 11h30l-3 29H8z"/><rect x="2" y="6" width="36" height="4" rx="2"/><path d="M13 6V3q0-2 2-2h10q2 0 2 2v3h-3V4h-8v2z"/></g>
<path d="M28 11h7l-3 29h-6z" opacity=".14"/><path d="M12 14l2 21" stroke="white" opacity=".38" stroke-width="2.5" stroke-linecap="round"/>
<g fill="#434d58"><circle cx="11" cy="42" r="3.3"/><circle cx="29" cy="42" r="3.3"/></g></svg>`;
const dot=i=>`<i style="background:${colors[i]||"#47a592"}"></i>`;
const css=`
:host{display:block;color:var(--primary-text-color);font-size:14px}*{box-sizing:border-box}
ha-card{display:block;padding:18px;container-type:inline-size;--line:var(--divider-color,#ddd);--sub:var(--secondary-text-color,#777);--accent:#007d78}
header,.row,nav,.days,.tiles,.week{display:flex;align-items:center;gap:8px}
header{margin-bottom:15px;gap:11px}h2,h3,p{margin:0}h2{font-size:19px;line-height:1.3}h3{font-size:15px}small{font-size:12px;color:var(--sub);line-height:1.5}header img{border-radius:8px}
.hero{background:#104743;color:white;border-radius:16px;padding:15px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.hero strong{font-size:22px;line-height:1.3;display:block;margin:3px 0}.hero svg{width:37px;height:46px}.hero small{color:#c4e7df}.hero b{font-weight:500}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);margin:10px 0;gap:6px}
.tile{border:1px solid var(--line);border-radius:12px;text-align:center;padding:11px 1px;display:grid;justify-items:center;gap:3px;font-size:12px}.tile b{font-size:13px}.tile svg{margin-bottom:3px}
nav{margin:18px 0 10px}nav h3{flex:1}button{background:none;color:inherit;font:inherit;cursor:pointer;border:none;padding:0;border-radius:9px;min-height:34px;min-width:0}nav button{padding:0 10px;background:var(--secondary-background-color,#eee)}nav button:not([data-now]){font-size:22px;width:34px}
button:focus-visible,button:hover{outline:2px solid var(--primary-color,#008577);outline-offset:-2px}
.days,.week{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center}.week{color:var(--sub);font-size:12px;margin-bottom:6px}
.days button{display:grid;align-content:center;justify-items:center;gap:4px;height:40px;font-size:13px}
.days .today{box-shadow:inset 0 0 0 1.5px #28a99e;font-weight:bold}.days [aria-pressed=true]{background:var(--accent);color:white}
i{display:inline-block;width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 .6px #ffffff80;flex-shrink:0}.dots{display:flex;height:8px;gap:2px}
.detail{margin:10px 0;font-size:13px;padding:10px;background:var(--secondary-background-color,#eee);border-radius:10px;overflow-wrap:anywhere}
section{margin-top:17px;border-top:1px solid var(--line);padding-top:15px}.row{margin:11px 0;font-size:13px}.row b{min-width:74px}.row span{flex:1}.row small{display:block}.row time{font-weight:600}
@container(max-width:335px){.tiles{grid-template-columns:repeat(2,1fr)}nav{gap:4px}nav h3{font-size:13px}nav button{padding:0 5px}.hero strong{font-size:19px}.row{flex-wrap:wrap}}
`;
class AWBCard extends HTMLElement{
 static getStubConfig(h){return defaults(h)}
 static getConfigElement(){return document.createElement(tag+"-editor")}
 constructor(){super();this.attachShadow({mode:"open"});this.shadowRoot.onclick=e=>{
 const b=e.target.closest("button");if(!b)return;
 if(this.error)this.key=null;if(b.dataset.day){this.selected=b.dataset.day;this.draw();this.shadowRoot.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return}
 this.selected=b.hasAttribute("data-now")?today():iso(new Date(Date.UTC(+this.month.slice(0,4),+this.month.slice(5,7)-1+Number(b.dataset.step),1)));
 this.month=this.selected.slice(0,7);this.sync()
 }}
 getCardSize(){return 15}
 connectedCallback(){this.sync();this.timer=setInterval(()=>this.sync(),60000)}
 disconnectedCallback(){clearInterval(this.timer)}
 setConfig(c){this.c={...c};this.key=null;this.sync()}
 set hass(h){this.h=h;this.sync()}
 sync(){
 if(!this.isConnected||!this.h||!this.c)return;
 const t=today();if(!this.month||this.t!==t&&this.month===this.t?.slice(0,7)){this.month=t.slice(0,7);this.selected=t}
 this.t=t;const id=this.c.calendar||calendars(this.h)[0];this.id=id;
 const state=this.h.states[id],next=this.h.states[this.c.sensor||sensor(id)];
 const key=[id,this.month,t,state?.last_updated,next?.last_updated,Math.floor(Date.now()/900000)].join("/");
 if(this.key===key)return;this.key=key;
 if(!state||["unknown","unavailable"].includes(state.state)){this.shadowRoot.innerHTML="<ha-card style='padding:20px'>Bitte einen verfügbaren AWB-Kalender auswählen.</ha-card>";return}
 this.next=next;this.events=null;this.error=false;this.draw();
 const first=this.month+"-01",last=iso(new Date(Date.UTC(+first.slice(0,4),+first.slice(5,7),1)));
 const from=add(first<t?first:t,-1),until=last>add(t,70)?last:add(t,70);
 const q=new URLSearchParams({start:date(from).toISOString(),end:date(add(until,1)).toISOString()});
 this.h.callApi("GET","calendars/"+encodeURIComponent(id)+"?"+q).then(data=>{
 if(key!==this.key)return;
 this.events=data.map(e=>{let label=e.summary.split(" – ")[0];return {day:e.start.date,label:label==="xmastree"?"Weihnachtsbaum":label,i:bins.indexOf(label),note:e.summary.split(" – ")[1]}}).filter(e=>e.day).sort((a,b)=>a.day.localeCompare(b.day));
 this.draw()
 }).catch(()=>{if(key===this.key){this.error=true;this.draw()}})
 }
 draw(){
 const {c,t,events:ev,month:m}=this;
 const a=this.next?.attributes||{},addr=a.adresse||this.h.states[this.id]?.attributes.friendly_name||"";
 let out=`<style>${css}</style><ha-card><header><img src="/awb_koeln_static/awb.png" width="34" height="34" alt=""><div><h2>${esc(c.title||"AWB Köln")}</h2><small>${esc(addr.replace(" Po ", " "))}</small></div></header>`;
 if(!ev){this.shadowRoot.innerHTML=out+(this.error?"Kalenderabruf fehlgeschlagen. <button data-now>Erneut versuchen</button>":"Abholungen werden geladen …")+"</ha-card>";return}
 const upcoming=ev.filter(e=>e.day>=t),first=upcoming[0]?.day,group=upcoming.filter(e=>e.day===first);
 const when=d=>{const n=(date(d)-date(t))/86400000;return n===0?"Heute":n===1?"Morgen":"In "+n+" Tagen"};
 if(first)out+=`<div class="hero">${group.map(e=>e.i<0?"🎄":bin(e.i)).join("")}<div><small>Nächste Abholung · ${fmt(first,{weekday:"short",day:"2-digit",month:"2-digit"})}</small><strong>${when(first)}</strong><b>${esc(group.map(e=>e.label).join(" + "))}</b></div></div>`;
 else out+="Keine Abholung in den nächsten 70 Tagen bekannt.";
 if(c.bins!==false)out+='<div class="tiles">'+bins.map((label,i)=>{const d=upcoming.find(e=>e.i===i)?.day;return `<div class="tile">${bin(i)}<b>${label}</b>${d?when(d):"–"}<small>${d?fmt(d):"offen"}</small></div>`}).join("")+"</div>";
 if(c.month!==false){
 const start=m+"-01",offset=(date(start).getUTCDay()+6)%7;
 out+=`<nav><h3>${fmt(start,{month:"long",year:"numeric"})}</h3><button data-now>Heute</button><button data-step="-1" aria-label="Vormonat">‹</button><button data-step="1" aria-label="Folgemonat">›</button></nav><div class="week">${"Mo Di Mi Do Fr Sa So".split(" ").map(w=>"<span>"+w+"</span>").join("")}</div><div class="days">${"<span></span>".repeat(offset)}`;
 for(let d=start;d.startsWith(m);d=add(d,1)){
 const hits=ev.filter(e=>e.day===d);
 out+=`<button data-day="${d}" class="${d===t?"today":""}" aria-pressed="${this.selected===d}" aria-label="${fmt(d)} ${esc(hits.map(e=>e.label).join(", "))}">${+d.slice(-2)}<span class="dots">${hits.map(e=>dot(e.i)).join("")}</span></button>`
 }
 const hits=ev.filter(e=>e.day===this.selected);
 out+='</div><div class="detail"><b>'+fmt(this.selected)+'</b> · '+(hits.map(e=>dot(e.i)+" "+esc(e.label)+(e.note?" ("+esc(e.note)+")":"")).join(" · ")||"Keine Abholung eingetragen")+"</div>";
 }
 if(c.shifts!==false){
 const list=a.naechste_verschiebungen;
 out+='<section><h3>Nächste Verschiebungen</h3>';
 if(!list?.length)out+=list?"Keine Abweichungen erkannt.":"Bitte den Sensor „Nächste Abholung“ im Editor prüfen.";
 else {out+=list.slice(0,c.count||5).map(e=>`<div class="row">${dot(bins.indexOf(e.tonne))}<b>${esc(e.tonne)}</b><span>${esc(e.hinweis.replace("vermutlich ",""))}</span><time>${fmt(e.datum,{day:"2-digit",month:"2-digit",year:"2-digit"})}</time></div>`).join("");out+="<small>Rechts steht der AWB-Abholtag. Die ursprünglichen Termine sind geschätzt.</small>"}
 out+="</section>"
 }
 this.shadowRoot.innerHTML=out+"</ha-card>"
 }
}
class Editor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});this.shadowRoot.addEventListener("change",e=>{
 const el=e.target,k=el.name,config={...this.c,[k]:el.type==="checkbox"?el.checked:k==="count"?Number(el.value):el.value};
 if(k==="calendar")delete config.sensor;
 this.c=config;this.draw();this.dispatchEvent(new CustomEvent("config-changed",{detail:{config},bubbles:true,composed:true}))
 })}
 set hass(h){const old=this.h;this.h=h;if(!old)this.draw()}
 setConfig(c){this.c={...c};this.draw()}
 draw(){if(!this.h||!this.c)return;
 const c=this.c,h=this.h,cal=calendars(h),id=c.calendar||cal[0];
 const select=(key,label,list,value)=>`<label>${label}<select name="${key}">${list.map(k=>`<option value="${esc(k)}" ${k===value?"selected":""}>${esc(h.states[k]?.attributes.friendly_name||k)}</option>`).join("")}</select></label>`;
 this.shadowRoot.innerHTML=`<style>label{display:block;margin:15px 0;font-weight:500}input:not([type=checkbox]),select{display:block;margin-top:6px;box-sizing:border-box;width:100%;padding:11px;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;font:inherit}input[type=checkbox]{accent-color:var(--primary-color);width:18px;height:18px;vertical-align:middle}</style>
 <label>Titel<input name="title" value="${esc(c.title||"AWB Köln")}"></label>
 ${select("calendar","Adresse · Abfuhrkalender",cal,id)}
 ${select("sensor","Sensor für Verschiebungen",Object.keys(h.states).filter(k=>k.startsWith("sensor.")&&h.states[k].attributes.naechste_verschiebungen),c.sensor||sensor(id))}
 ${[["bins","Farbige Tonnen mit Countdown"],["month","Monatskalender"],["shifts","Nächste Verschiebungen"]].map(([key,label])=>`<label><input type="checkbox" name="${key}" ${c[key]!==false?"checked":""}> ${label}</label>`).join("")}
 ${c.shifts===false?"":select("count","Anzahl der Verschiebungen",[1,2,3,4,5],c.count||5)}`
 }
}
if(!customElements.get(tag)){
 customElements.define(tag+"-editor",Editor);customElements.define(tag,AWBCard);
 (window.customCards??=[]).push({type:tag,name:"AWB Köln",description:"Abholungen, Tonnen, Monatskalender und Verschiebungen",preview:true})
}

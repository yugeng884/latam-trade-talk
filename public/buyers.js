/* 买家及会话仅保存在本机；三套布局共用同一份数据，各有独立搜索状态。 */
(function () {
'use strict';
const K={g:'latam_buyers_groups',b:'latam_buyers',s:'latam_buyer_sessions',a:'latam_active_buyer'};
const ALL='__all__', NONE='__none__', LOOSE='__loose__';
const $=id=>document.getElementById(id);
const root=$('view-buyers');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const save=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let G=load(K.g,[]), B=load(K.b,[]), S=load(K.s,{}), ACTIVE=localStorage.getItem(K.a)||null;
let CURG=ALL, SELECTED=new Set(), UNDO=null, FC={country:'',lang:'',tag:''};
let DETAIL=null, DRAG=null, LAYOUT='', modalTrigger=null;
const layoutNames={a:'名单视图',b:'分组看板',c:'会话侧栏'};
const icons={
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2h14ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="7" r="4"/>',
  inbox:'<path d="M4 9 6.2 4h11.6L20 9v11H4zM4 10h5l1 2h4l1-2h5"/>',
  folder:'<path d="M4 5h6l2 2h7a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/>',
  folderPlus:'<path d="M4 5h6l2 2h7a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 13h6m-3-3v6"/>',
  circlePlus:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/>',
  userPlus:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2H2ZM16 10h6m-3-3v6"/>',
  chat:'<path d="M20 11.5a8.5 8.5 0 0 1-12 7.6L4 21l1-4a8.5 8.5 0 1 1 15-5.5Z"/>',
  settings:'<path d="m10 3-.6 2.2a8 8 0 0 0-2 .9l-2.1-.6-2 3.4L4.9 11a8 8 0 0 0 0 2l-1.6 2.1 2 3.4 2.2-.6a8 8 0 0 0 1.9 1L10 21h4l.6-2.2a8 8 0 0 0 2-.9l2.1.6 2-3.4-1.6-2.1a8 8 0 0 0 0-2l1.6-2.1-2-3.4-2.2.6a8 8 0 0 0-1.9-1L14 3z"/><circle cx="12" cy="12" r="3"/>',
  pin:'<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  filter:'<path d="M3 6h18M6 12h12m-9 6h6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  more:'<path stroke-width="2.6" d="M5 12h.01M12 12h.01M19 12h.01"/>',
  grip:'<path stroke-width="2.4" d="M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  collapse:'<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>',
  selected:'<rect x="2" y="2" width="20" height="20" rx="4" fill="currentColor" stroke="none"/><path d="m7 12 3.5 3.5 6-7" stroke="#10271a" stroke-width="2"/>'
};
const icon=name=>`<svg class="bw-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name]}</svg>`;
const safe=s=>esc(s??'');
const attr=s=>safe(s);
const gid=()=>'g'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const bid=()=>'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const validGroup=id=>id===NONE||G.some(g=>g.id===id);
const groupOf=b=>validGroup(b.groupId)?b.groupId:NONE;
const gname=id=>id===ALL?'全部买家':G.find(g=>g.id===id)?.name||'未分组';
const buyer=id=>B.find(b=>b.id===id);
const countIn=id=>id===ALL?B.length:B.filter(b=>groupOf(b)===id).length;
function persist(){save(K.g,G);save(K.b,B);save(K.s,S);if(ACTIVE)localStorage.setItem(K.a,ACTIVE);else localStorage.removeItem(K.a)}

function snapshot(){return {chat:CHAT.slice(),pins:PINS.slice(),mode:sampleActive?beforeSampleMode:MODE,src:sourceForArchive(),fromIntent:false}}
BUYERS_ARCHIVE=function(){
  S[ACTIVE&&buyer(ACTIVE)?ACTIVE:LOOSE]=snapshot();
  save(K.s,S);
};

function seed(){
  if(localStorage.getItem(K.b)!==null)return;
  for(const [id,name] of [['demo-focus','重点跟进'],['demo-long','长期合作']]){
    if(!G.some(g=>g.name===name))G.push({id,name});
  }
  const focus=G.find(g=>g.name==='重点跟进').id, long=G.find(g=>g.name==='长期合作').id;
  const tags=['除湿机','工业配件'];
  B=[
    {id:'demo-santos',company:'Santos Clima',contact:'Carlos Oliveira',country:'巴西',lang:'葡萄牙语',tags,groupId:focus},
    {id:'demo-andina',company:'Andina Sur',contact:'Camila Rojas',country:'智利',lang:'西班牙语',tags,groupId:focus},
    {id:'demo-lima',company:'Lima Norte',contact:'Lucía Vargas',country:'秘鲁',lang:'西班牙语',tags,groupId:NONE},
    {id:'demo-atlas',company:'Atlas Frio',contact:'Rafael Costa',country:'巴西',lang:'葡萄牙语',tags,groupId:long}
  ];
  const text='Temos interesse no desumidificador com dois painéis. Por favor, envie a ficha técnica, o preço, a garantia e o prazo de entrega no porto de Santos.';
  S['demo-santos']={chat:[{who:'client',text,zh:'我们有兴趣采购双面板除湿机。请发技术资料、报价、质保以及到桑托斯港的交期。',subject:'双面板除湿机询盘',t:Date.now()-86400000*2}],pins:[],mode:'chat',src:text,fromIntent:false};
  CURG=focus;
  SELECTED.add('demo-santos');
  DETAIL='demo-santos';
  persist();
}

/* ---------- 顶部买家条：会话页显示「买家公司 · 当前分组」 ---------- */
function renderStrip(){
  const el=$('buyerStrip');
  const userIcon='<svg class="wb-icon" aria-hidden="true"><use href="#wb-user"></use></svg>';
  const chevron='<svg class="wb-icon" aria-hidden="true"><use href="#wb-down"></use></svg>';
  const avatar='<span class="wb-avatar">'+userIcon+'</span>';
  el.classList.toggle('is-loose',!ACTIVE||!buyer(ACTIVE));
  if(!ACTIVE||!buyer(ACTIVE)){
    el.innerHTML='<div class="wb-buyer-identity">'+avatar+'<div><span class="bs-name">未关联买家</span><span class="bs-hint">可将当前会话归到买家名下</span></div></div>'+
      '<div class="wb-tools"><button class="wb-secondary" id="linkExisting" type="button">关联已有买家</button>'+
      '<button class="wb-secondary" id="linkNew" type="button">新建买家</button></div>';
  }else{
    const b=buyer(ACTIVE), locale=[b.country,b.lang].filter(Boolean).map(esc).join(' · ');
    el.innerHTML='<div class="wb-buyer-identity">'+avatar+'<div><div class="wb-buyer-name"><span class="bs-name">'+esc(b.company)+'</span>'+
      '<button class="bs-group" id="stripGroup" type="button" title="点击更改分组，无需退出聊天">'+esc(gname(b.groupId))+chevron+'</button></div>'+
      (locale?'<span class="bs-hint">'+locale+'</span>':'')+'</div></div>'+
      '<div class="wb-tools"><button class="wb-secondary" id="switchBuyer" type="button">切换买家</button>'+
      '<button class="wb-secondary" id="unlinkBuyer" type="button">取消关联</button></div>';
  }
  if($('linkExisting'))$('linkExisting').onclick=()=>openLinkModal('existing');
  if($('linkNew'))$('linkNew').onclick=()=>openLinkModal('new');
  if($('switchBuyer'))$('switchBuyer').onclick=()=>openLinkModal('switch');
  if($('unlinkBuyer'))$('unlinkBuyer').onclick=()=>{
    archiveCurrent(); // 先把当前消息归档回该买家，保证买家会话完整
    S[LOOSE]=snapshot(); // 同一份内容另存为未关联会话，后续编辑不再覆盖别人
    ACTIVE=null;localStorage.removeItem(K.a);save(K.s,S);
    resetBuyerFlow();renderStrip();syncSourceMeta();show(1);
    note('已取消关联。当前消息已作为未关联会话保留在本机，打开其他买家不会覆盖它。');
  };
  if($('stripGroup'))$('stripGroup').onclick=()=>openGroupPick([ACTIVE]);
}
/* 把当前三步流程的工作状态归档到 active buyer（未关联则归到 LOOSE） */
function archiveCurrent(){BUYERS_ARCHIVE()}
/* 打开某买家会话：先归档当前，再载入目标会话，回到沟通台 */
function openSession(id){
  if(!buyer(id))return;
  archiveCurrent();resetBuyerFlow();
  DETAIL=id;
  ACTIVE=id;localStorage.setItem(K.a,id);
  const s=S[id]||{chat:[],pins:[],mode:MODE,src:'',fromIntent:false};
  S[id]=s; // 首次打开也落一条空会话，便于后续归档
  CHAT=(s.chat||[]).slice();PINS=(s.pins||[]).slice();
  $('src').value=s.src||'';
  setMode(s.mode||MODE);
  save(K.s,S);
  localStorage.setItem('latam_chat',JSON.stringify(CHAT)); // 同步全局镜像，避免两套状态打架
  localStorage.setItem('latam_pins',JSON.stringify(PINS));
  renderStrip();showView('chat');show(1);
  $('screen-input').querySelector('h1').focus({preventScroll:true});
}

/* ------------ 导航、展开和对话框 ------------ */
const identity='<span class="bw-brand"><span class="bw-brand-blue">言外之意</span><span class="bw-brand-gold">Entrelíneas</span></span><span class="bw-divider" aria-hidden="true"></span><span class="bw-page">买家分组</span>';
const nav=`<button class="bw-nav-item" data-chat type="button">${icon('chat')}会话</button><button class="bw-nav-item is-active" data-overview type="button" aria-current="page">${icon('users')}买家分组</button><button class="bw-nav-item" data-settings type="button">${icon('settings')}设置</button>`;
root.querySelectorAll('.bw-identity').forEach(el=>el.innerHTML=identity);
root.querySelectorAll('.bw-nav').forEach(el=>el.innerHTML=nav);
root.querySelectorAll('[data-bw-icon]').forEach(el=>el.outerHTML=icon(el.dataset.bwIcon));
function setLayout(key){
  LAYOUT=layoutNames[key]?key:'';
  $('buyerLayouts').classList.toggle('is-focused',!!LAYOUT);
  for(const [id,name] of Object.entries(layoutNames)){
    const layout=$('layout-'+id), btn=layout.querySelector('[data-focus-layout]');
    layout.hidden=!!LAYOUT&&LAYOUT!==id;
    const active=LAYOUT===id;
    btn.innerHTML=icon(active?'collapse':'expand');
    btn.title=active?'返回三种布局':'展开'+name;
    btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('aria-pressed',String(active));
  }
}
function showView(v,updateUrl=true){
  const isBuyers=v==='buyers';
  document.body.classList.toggle('buyer-view',isBuyers);
  $('view-chat').classList.toggle('on',!isBuyers);
  root.classList.toggle('on',isBuyers);
  $('navChat').classList.toggle('on',!isBuyers);
  $('navBuyers').classList.toggle('on',isBuyers);
  for(const id of ['navChat','navBuyers']){const el=$(id);if(el.classList.contains('on'))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')}
  document.title=(isBuyers?'买家分组':'会话')+' · 言外之意 Entrelíneas';
  if(updateUrl){
    const url=location.href.split('#')[0]+(isBuyers?'':'#chat');
    if(location.href!==url)history.replaceState(null,'',url);
  }
  note('');
  if(isBuyers)renderBuyers();else renderStrip();
  window.scrollTo(0,0);
}
$('navChat').onclick=()=>{archiveCurrent();showView('chat')};
$('navBuyers').onclick=()=>{archiveCurrent();showView('buyers');$('buyersTitle').focus({preventScroll:true})};
window.addEventListener('hashchange',()=>{archiveCurrent();showView(location.hash==='#chat'?'chat':'buyers',false)});

function modal(html){
  if(!$('modal').classList.contains('on'))modalTrigger=document.activeElement;
  const box=$('modalBox');
  box.innerHTML=html;
  box.querySelector('h3').id='modalTitle';
  $('modal').classList.add('on');
  document.querySelector('main').inert=true;
  $('appHeader').inert=true;
  (box.querySelector('input:not([hidden]),select:not([hidden])')||box).focus();
}
function closeModal(){
  $('modal').classList.remove('on');
  $('modalBox').replaceChildren();
  document.querySelector('main').inert=false;
  $('appHeader').inert=false;
  if(modalTrigger?.isConnected)modalTrigger.focus({preventScroll:true});
  modalTrigger=null;
}
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal()});
$('modal').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();closeModal();return}
  if(e.key!=='Tab')return;
  const els=[...$('modalBox').querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled)')];
  if(!els.length)return;
  if(e.shiftKey&&(document.activeElement===els[0]||document.activeElement===$('modalBox'))){e.preventDefault();els.at(-1).focus()}
  else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0].focus()}
});
function openSettings(){
  const options=Object.entries({'':'三种布局',...layoutNames});
  modal('<h3>工作区布局</h3><div class="bw-layout-actions">'+options.map(([key,label])=>`<button class="ghost" type="button" data-layout-setting="${key}" aria-pressed="${LAYOUT===key}">${label}</button>`).join('')+'</div><div class="m-row"><button class="ghost" id="mCancel" type="button">关闭</button></div>');
  $('mCancel').onclick=closeModal;
  $('modalBox').querySelectorAll('[data-layout-setting]').forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.layoutSetting;
    closeModal();setLayout(key);
    if(key)$('layout-'+key).querySelector('[data-focus-layout]').focus({preventScroll:true});
  });
}

/* ------------ 公共分组动作 ------------ */
function groupOptions(current,onlyGroups=false){
  return (onlyGroups?G:[{id:NONE,name:'未分组'},...G]).map(g=>`<option value="${attr(g.id)}"${g.id===current?' selected':''}>${safe(g.name)}</option>`).join('');
}
function openGroupPick(ids){
  const b=buyer(ids[0]);
  if(!b)return;
  modal(`<h3>移动到分组</h3><p class="m-sub">${safe(b.company)}</p><label for="mGroup">选择分组</label><select id="mGroup">${groupOptions(groupOf(b))}</select><div class="m-row"><button class="ghost" id="mCancel" type="button">取消</button><button id="mOK" type="button">移动</button></div>`);
  $('mCancel').onclick=closeModal;
  $('mOK').onclick=()=>moveBuyers(ids,$('mGroup').value,closeModal);
}
function moveBuyers(ids,target,done){
  if(!validGroup(target))return;
  const changes=[...new Set(ids)].map(buyer).filter(Boolean).map(b=>({id:b.id,from:groupOf(b)})).filter(c=>c.from!==target);
  if(done)done();
  if(!changes.length){renderList();return}
  changes.forEach(c=>{buyer(c.id).groupId=target;SELECTED.delete(c.id)});
  UNDO=changes;
  persist();renderBuyers();renderStrip();
  if(root.classList.contains('on')){
    $('undoBar').hidden=false;
    $('undoText').textContent='已移动 '+changes.length+' 位买家至「'+gname(target)+'」';
  }else note('已移动至「'+gname(target)+'」。');
}
$('undoBtn').onclick=()=>{
  if(!UNDO)return;
  UNDO.forEach(c=>{const b=buyer(c.id);if(b)b.groupId=validGroup(c.from)?c.from:NONE});
  UNDO=null;
  $('undoBar').hidden=true;
  persist();renderBuyers();renderStrip();
  // 撤销按钮消失后，将焦点还给当前方案的标题。
  $('layout-'+(LAYOUT||'a')).querySelector('[data-focus-layout]').focus({preventScroll:true});
};
function duplicateGroup(name,id){return name==='全部买家'||name==='未分组'||G.some(g=>g.name===name&&g.id!==id)}

/* ------------ A：名单与筛选 ------------ */
const editGroupButton=(g,cls)=>`<button class="bw-icon-btn bw-fade-action ${cls}" data-edit-group="${attr(g.id)}" type="button" aria-label="管理${attr(g.name)}" title="重命名或删除分组">${icon('more')}</button>`;
function renderGroups(){
  const groupRow=(g,ico,edit=false)=>`<div class="bw-group-row"><button type="button" class="bw-group-item${CURG===g.id?' is-active':''}" data-group="${attr(g.id)}" aria-pressed="${CURG===g.id}">${icon(ico)}<span class="bw-group-name">${safe(g.name)}</span><span class="bw-group-count">${countIn(g.id)}</span></button>${edit?editGroupButton(g,'bw-group-edit'):''}</div>`;
  $('groupList').innerHTML='<div class="bw-group-section">'+groupRow({id:ALL,name:'全部买家'},'users')+groupRow({id:NONE,name:'未分组'},'inbox')+'</div><div class="bw-group-section"><h3 class="bw-group-heading">自定义分组</h3>'+G.map(g=>groupRow(g,'folder',true)).join('')+'</div>';
}
const filterFields={fCountry:'country',fLang:'lang',fTag:'tag'};
function fillFilters(){
  const unique=arr=>[...new Set(arr.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
  for(const [id,field,label,values] of [
    ['fCountry','country','全部国家',B.map(b=>b.country)],['fLang','lang','全部语言',B.map(b=>b.lang)],['fTag','tag','全部标签',B.flatMap(b=>b.tags||[])]
  ]){
    const options=unique(values);
    if(FC[field]&&!options.includes(FC[field]))FC[field]='';
    $(id).replaceChildren(new Option(label,''),...options.map(x=>new Option(x,x)));
    $(id).value=FC[field];
  }
}
const matches=(b,q)=>[b.company,b.contact].some(v=>String(v??'').toLocaleLowerCase().includes(q));
const query=id=>$(id).value.trim().toLocaleLowerCase();
function listBuyers(){
  const q=query('buyerSearch');
  return B.filter(b=>(CURG===ALL||groupOf(b)===CURG)&&matches(b,q)
    &&(!FC.country||b.country===FC.country)&&(!FC.lang||b.lang===FC.lang)&&(!FC.tag||(b.tags||[]).includes(FC.tag)));
}
const langShort=lang=>lang?.startsWith('葡萄牙语')?'葡语':lang?.startsWith('西班牙语')?'西语':lang;
const tagsHtml=tags=>(tags||[]).map((t,i)=>`<span class="bw-tag${t==='工业配件'||(t!=='除湿机'&&i%2===1)?' is-amber':''}">${safe(t)}</span>`).join('');
function renderList(){
  const rows=listBuyers();
  $('curGroupName').textContent=gname(CURG);
  $('filterToggle').classList.toggle('has-filter',Object.values(FC).some(Boolean));
  $('buyerRows').innerHTML=rows.map(b=>{
    const loc=[b.country,langShort(b.lang)].filter(Boolean).join(' · ')||'—';
    const checked=SELECTED.has(b.id);
    return `<tr class="${checked?'is-checked':''}"><td><input type="checkbox" data-sel="${attr(b.id)}" aria-label="选择 ${attr(b.company)}"${checked?' checked':''}></td>
      <td class="bw-company" title="${attr(b.contact)}">${safe(b.company)}</td><td title="${attr([b.country,b.lang].filter(Boolean).join(' · '))}">${safe(loc)}</td>
      <td><div class="bw-tags">${tagsHtml(b.tags)||'—'}</div></td>
      <td><div class="bw-ops"><button type="button" class="bw-button" data-open="${attr(b.id)}">打开会话</button><button type="button" class="bw-icon-btn bw-fade-action" data-row-info="${attr(b.id)}" title="买家资料与分组" aria-label="${attr(b.company)} 的资料与分组">${icon('more')}</button></div></td></tr>`;
  }).join('');
  const empty=$('buyerEmpty');
  empty.hidden=rows.length>0;
  empty.textContent=rows.length?'':query('buyerSearch')||Object.values(FC).some(Boolean)?'未找到匹配买家':'该分组暂无买家';
  renderBulk(rows);
}
function renderBulk(rows=listBuyers()){
  const visible=rows.filter(b=>SELECTED.has(b.id));
  $('chkAll').disabled=!rows.length;
  $('chkAll').checked=rows.length>0&&visible.length===rows.length;
  $('chkAll').indeterminate=rows.length>0&&visible.length>0&&visible.length<rows.length;
  $('bulkBar').hidden=!visible.length;
  $('bulkInfo').textContent=visible.length?'已选 '+visible.length+' 位':'';
  if(visible.length)$('bulkTarget').innerHTML='<option value="" selected disabled>移动到分组</option>'+groupOptions('');
}
function openBuyerRecord(id){
  const b=buyer(id);if(!b)return;
  const fields=[['联系人',b.contact],['国家 / 语言',[b.country,b.lang].filter(Boolean).join(' · ')],['产品标签',(b.tags||[]).join('、')],['当前分组',gname(groupOf(b))],['最近联系',b.lastContact]];
  modal(`<h3>${safe(b.company)}</h3><dl class="bw-buyer-record">${fields.map(([label,value])=>`<dt>${label}</dt><dd>${safe(value||'—')}</dd>`).join('')}</dl><div class="m-row"><button class="ghost" id="mCancel" type="button">关闭</button><button id="mOK" type="button">移动到分组</button></div>`);
  $('mCancel').onclick=closeModal;
  $('mOK').onclick=()=>openGroupPick([id]);
}
$('buyerRows').onchange=e=>{
  const id=e.target.dataset.sel;if(!id)return;
  if(e.target.checked)SELECTED.add(id);else SELECTED.delete(id);
  e.target.closest('tr').classList.toggle('is-checked',e.target.checked);
  renderBulk();
};
$('chkAll').onchange=e=>{
  listBuyers().forEach(b=>e.target.checked?SELECTED.add(b.id):SELECTED.delete(b.id));
  renderList();
};
$('bulkCancel').onclick=()=>{SELECTED.clear();renderList();$('chkAll').focus()};
$('bulkTarget').onchange=e=>moveBuyers(listBuyers().filter(b=>SELECTED.has(b.id)).map(b=>b.id),e.target.value,()=>{SELECTED.clear()});
$('buyerSearch').oninput=()=>{SELECTED.clear();renderList()};
function setFiltersOpen(open){$('buyerFilters').hidden=!open;$('filterToggle').setAttribute('aria-expanded',String(open))}
$('filterToggle').onclick=()=>setFiltersOpen($('buyerFilters').hidden);
Object.entries(filterFields).forEach(([id,field])=>$(id).onchange=e=>{FC[field]=e.target.value;SELECTED.clear();renderList()});
$('resetFilters').onclick=()=>{FC={country:'',lang:'',tag:''};fillFilters();renderList();setFiltersOpen(false);$('filterToggle').focus()};
document.addEventListener('click',e=>{if(!e.target.closest('.bw-filter'))setFiltersOpen(false)});
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('buyerFilters').hidden){setFiltersOpen(false);$('filterToggle').focus()}});

/* ------------ B：横向分组和卡片拖放 ------------ */
function renderBoard(){
  const board=$('buyerBoard'), q=query('boardSearch');
  const groups=[{id:NONE,name:'未分组'},...G];
  board.style.setProperty('--bw-cols',groups.length);
  board.innerHTML=groups.map(g=>{
    const rows=B.filter(b=>groupOf(b)===g.id&&matches(b,q));
    const cards=rows.map(b=>`<div class="bw-board-card" draggable="true" data-board-buyer="${attr(b.id)}"><button type="button" class="bw-grip" data-pick-move="${attr(b.id)}" aria-label="移动 ${attr(b.company)} 到分组" title="拖动卡片或点击更改分组">${icon('grip')}</button><div class="bw-card-main"><button type="button" class="bw-card-name" data-open="${attr(b.id)}" title="打开 ${attr(b.company)} 的会话">${safe(b.company)}</button><div class="bw-tags">${tagsHtml(b.tags)}</div></div></div>`).join('');
    return `<section class="bw-col${g.id===CURG&&g.id!==ALL?' is-accent':''}" data-board-group="${attr(g.id)}" aria-label="${attr(g.name)}"><div class="bw-col-head"><h3>${safe(g.name)}</h3><span class="bw-col-count">${rows.length}</span>${g.id!==NONE?editGroupButton(g,''):''}</div><div class="bw-col-cards">${cards||'<div class="bw-drop-empty">'+(q?'无匹配买家':'暂无买家')+'</div>'}</div></section>`;
  }).join('');
}
const board=$('buyerBoard');
function clearDrag(){
  board.querySelectorAll('.is-dragged,.is-drop-target').forEach(el=>el.classList.remove('is-dragged','is-drop-target'));
  DRAG=null;
}
board.addEventListener('dragstart',e=>{
  const card=e.target.closest('[data-board-buyer]');
  if(!card)return;
  DRAG=card.dataset.boardBuyer;
  if(e.dataTransfer){e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',DRAG)}
  card.classList.add('is-dragged');
});
board.addEventListener('dragend',clearDrag);
board.addEventListener('dragleave',e=>{if(!board.contains(e.relatedTarget))board.querySelector('.is-drop-target')?.classList.remove('is-drop-target')});
board.addEventListener('dragover',e=>{
  const col=e.target.closest('[data-board-group]');
  const b=DRAG&&buyer(DRAG);
  board.querySelectorAll('.is-drop-target').forEach(el=>{if(el!==col)el.classList.remove('is-drop-target')});
  if(!col||!b||groupOf(b)===col.dataset.boardGroup)return;
  e.preventDefault();
  if(e.dataTransfer)e.dataTransfer.dropEffect='move';
  col.classList.add('is-drop-target');
});
board.addEventListener('drop',e=>{
  const col=e.target.closest('[data-board-group]'), id=DRAG;
  clearDrag();
  if(!col||!id)return;
  e.preventDefault();
  moveBuyers([id],col.dataset.boardGroup);
});
$('boardSearch').oninput=renderBoard;

/* ------------ C：名单选择与会话详情 ------------ */
function renderDetail(){
  const list=B.filter(b=>matches(b,query('detailSearch')));
  const b=list.find(x=>x.id===DETAIL)||list.find(x=>x.id===ACTIVE)||list[0];
  const directory=$('buyerDirectory'), scroll=directory.scrollTop;
  directory.innerHTML=list.map(x=>`<button type="button" class="bw-person${b===x?' is-active':''}" data-detail="${attr(x.id)}" aria-pressed="${b===x}">${icon('users')}<span>${safe(x.company)}</span></button>`).join('')||'<div class="bw-empty">未找到匹配买家</div>';
  directory.scrollTop=scroll;
  const detail=$('buyerDetail');
  if(!b){detail.innerHTML='<div class="bw-empty">'+(B.length?'没有匹配的买家详情':'暂无买家')+'</div>';return}
  const s=S[b.id];
  const msg=s?.chat?.at(-1);
  const subject=msg?.subject||msg?.zh||msg?.text||null;
  const place=[b.country,b.lang].filter(Boolean);
  detail.innerHTML=`<h3 id="buyerDetailName" title="${attr(b.contact)}">${safe(b.company)}</h3>
    <dl class="bw-detail-info"><div class="bw-detail-line"><dt><label for="detailGroup">当前分组</label></dt><dd><select class="bw-select" id="detailGroup">${groupOptions(groupOf(b))}</select></dd></div>
    <div class="bw-detail-line bw-locale"><dt>${icon('pin')}<span class="bw-visually-hidden">国家 / 语言</span></dt><dd>${place.map(v=>`<span>${safe(v)}</span>`).join('')||'—'}</dd></div>
    <div class="bw-detail-line"><dt>${icon('chat')}最近会话</dt><dd class="bw-detail-subject" title="${attr(subject)}">${safe(subject||'暂无会话')}</dd></div></dl>
    <button type="button" class="bw-primary" data-open="${attr(b.id)}">打开会话</button>`;
  $('detailGroup').onchange=e=>{moveBuyers([b.id],e.target.value);$('detailGroup')?.focus({preventScroll:true})};
}
$('detailSearch').oninput=renderDetail;

function renderBuyers(){renderGroups();fillFilters();renderList();renderBoard();renderDetail()}
function restore(rootId,attrName,value){
  const selector='[data-'+attrName+']';
  [...$(rootId).querySelectorAll(selector)].find(el=>el.getAttribute('data-'+attrName)===value)?.focus({preventScroll:true});
}
root.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const d=btn.dataset;
  if(d.open)return openSession(d.open);
  if(d.chat!==undefined){archiveCurrent();showView('chat');return}
  if(d.overview!==undefined){setLayout('');return}
  if(d.settings!==undefined)return openSettings();
  if(d.focusLayout){setLayout(LAYOUT===d.focusLayout?'':d.focusLayout);window.scrollTo(0,0);return}
  if(d.group){
    CURG=d.group;SELECTED.clear();renderGroups();renderList();renderBoard();
    restore('groupList','group',d.group);return;
  }
  if(d.editGroup)return openGroupEdit(d.editGroup);
  if(d.newGroup!==undefined)return openNewGroup();
  if(d.addBuyer)return openAddBuyer(d.addBuyer);
  if(d.rowInfo)return openBuyerRecord(d.rowInfo);
  if(d.pickMove)return openGroupPick([d.pickMove]);
  if(d.detail){DETAIL=d.detail;renderDetail();restore('buyerDirectory','detail',d.detail)}
});

/* ------------ 分组和买家表单 ------------ */
function formError(text,id){
  const box=$('modalBox');
  let msg=box.querySelector('.bw-form-error');
  if(!msg){msg=document.createElement('p');msg.className='bw-form-error';msg.setAttribute('role','alert');box.querySelector('.m-row').before(msg)}
  msg.textContent=text;
  $(id).focus();
}
function openNewGroup(){
  modal('<h3>新建分组</h3><label for="mGName">分组名称</label><input type="text" id="mGName" maxlength="60" placeholder="例如：重点跟进"><div class="m-row"><button class="ghost" id="mCancel" type="button">取消</button><button id="mOK" type="button">创建</button></div>');
  $('mCancel').onclick=closeModal;
  $('mOK').onclick=()=>{
    const name=$('mGName').value.trim();
    if(!name)return formError('请输入分组名称。','mGName');
    if(duplicateGroup(name))return formError('已有同名分组，请换一个名称。','mGName');
    const g={id:gid(),name};G.push(g);CURG=g.id;SELECTED.clear();
    persist();closeModal();renderBuyers();
  };
  $('mGName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('mOK').click()};
}
function openGroupEdit(id){
  const g=G.find(x=>x.id===id);if(!g)return;
  const n=countIn(id);
  modal(`<h3>管理分组</h3><label for="mGName">分组名称</label><input type="text" id="mGName" maxlength="60" value="${attr(g.name)}"><div class="m-row"><button class="ghost" id="mCancel" type="button">取消</button><button class="ghost" id="mDelete" type="button" style="color:var(--risk)">删除分组</button><button id="mRename" type="button">保存</button></div>`);
  $('mCancel').onclick=closeModal;
  $('mRename').onclick=()=>{
    const name=$('mGName').value.trim();
    if(!name)return formError('请输入分组名称。','mGName');
    if(duplicateGroup(name,id))return formError('已有同名分组。','mGName');
    g.name=name;persist();closeModal();renderBuyers();renderStrip();
  };
  $('mGName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('mRename').click()};
  $('mDelete').onclick=()=>{
    modal(`<h3>删除分组「${safe(g.name)}」？</h3><div class="m-warn">组内的 ${n} 位买家将移至未分组，买家和会话不会被删除。</div><div class="m-row"><button class="ghost" id="mCancel2" type="button">取消</button><button id="mOK2" type="button">确认删除</button></div>`);
    $('mCancel2').onclick=closeModal;
    $('mOK2').onclick=()=>{
      B.filter(b=>groupOf(b)===id).forEach(b=>b.groupId=NONE);
      G=G.filter(x=>x.id!==id);
      if(CURG===id)CURG=NONE;
      SELECTED.clear();UNDO=null;$('undoBar').hidden=true;
      persist();closeModal();renderBuyers();renderStrip();
    };
  };
}
function buyerForm(pre,okLabel){
  const field=(label,id,value,max)=>`<label for="${id}">${label}</label><input type="text" id="${id}" maxlength="${max}" value="${attr(value)}">`;
  return field('公司 *','mCo',pre.company,120)+field('联系人','mCt',pre.contact,100)
    +field('国家或地区','mCountry',pre.country,60)+field('沟通语言','mLang',pre.lang,60)
    +field('产品标签（用逗号分隔）','mTags',(pre.tags||[]).join('，'),160)
    +`<label for="mGroup">分组</label><select id="mGroup">${groupOptions(pre.groupId)}</select><div class="m-row"><button class="ghost" id="mCancel" type="button">取消</button><button id="mOK" type="button">${okLabel}</button></div>`;
}
function readForm(){
  return {company:$('mCo').value.trim(),contact:$('mCt').value.trim(),country:$('mCountry').value.trim(),
    lang:$('mLang').value.trim(),tags:[...new Set($('mTags').value.split(/[,，]/).map(s=>s.trim()).filter(Boolean))],
    groupId:$('mGroup').value};
}
function createBuyerFromForm(after){
  const v=readForm();
  if(!v.company)return formError('请输入公司名称。','mCo');
  if(B.some(b=>b.company.toLocaleLowerCase()===v.company.toLocaleLowerCase()))return formError('该公司已存在，请勿重复添加。','mCo');
  const b={id:bid(),lastContact:new Date().toISOString().slice(0,10),...v};
  B.push(b);persist();closeModal();after(b);renderBuyers();renderStrip();
  note('已添加「'+b.company+'」'+(ACTIVE===b.id?'并关联会话':'')+'。');
}
function openAddBuyer(layout){
  const groupId=layout==='a'&&validGroup(CURG)?CURG:NONE;
  modal('<h3>添加买家</h3>'+buyerForm({groupId},'添加'));
  $('mCancel').onclick=closeModal;
  $('mOK').onclick=()=>createBuyerFromForm(b=>{
    if(layout==='c'){DETAIL=b.id;$('detailSearch').value=''}
    else if(layout==='b')$('boardSearch').value='';
    else {$('buyerSearch').value='';FC={country:'',lang:'',tag:''};if(CURG!==ALL)CURG=b.groupId}
  });
}

function openLinkModal(mode){
  if(mode==='new'){
    modal("<h3>新建买家并关联会话</h3><p class='m-sub'>当前会话将归入新买家。buyerId 独立生成，不与已有客户合并。</p>"+buyerForm({},'新建并关联'));
    $('mCancel').onclick=closeModal;
    $('mOK').onclick=()=>createBuyerFromForm(b=>{
      archiveCurrent(); // 先把当前会话存进 LOOSE
      const loose=S[LOOSE]||{chat:[],pins:[]};
      const s=S[b.id]||{chat:[],pins:[],mode:MODE,src:'',fromIntent:false};
      s.chat=(loose.chat||[]).slice();s.pins=(loose.pins||[]).slice();
      s.mode=loose.mode||MODE;s.src=loose.src||'';s.fromIntent=false;
      S[b.id]=s;delete S[LOOSE]; // 转入新买家，清掉未关联副本
      ACTIVE=b.id;localStorage.setItem(K.a,b.id);save(K.s,S);
      resetBuyerFlow();$('src').value=s.src;setMode(s.mode);show(1);
      localStorage.setItem('latam_chat',JSON.stringify(s.chat));localStorage.setItem('latam_pins',JSON.stringify(s.pins));
    });
    return;
  }
  const isSwitch=mode==='switch';
  modal("<h3>"+(isSwitch?'切换买家会话':'关联已有买家')+"</h3><p class='m-sub'>"+
    (isSwitch?'先归档当前会话，再打开所选买家的会话。消息不会复制给别的买家。':'把当前会话关联到已有客户，避免重复建档。不会新建买家，也不会复制消息。')+"</p>"+
    (B.length?"<label>选择买家</label><select id='mPick'>"+B.map(b=>"<option value='"+b.id+"'>"+esc(b.company)+" · "+esc(b.contact)+(ACTIVE===b.id?'（当前）':'')+"</option>").join('')+"</select>"+
      "<div class='m-row'><button class='ghost' id='mCancel' type='button'>取消</button><button id='mOK' type='button'>"+(isSwitch?'切换到该买家':'关联到该买家')+"</button></div>":
      "<div class='m-warn'>还没有买家记录，请先新建买家。</div><div class='m-row'><button id='mCancel' type='button'>关闭</button></div>"));
  $('mCancel').onclick=closeModal;
  if($('mOK'))$('mOK').onclick=()=>{
    const id=$('mPick').value;
    if(isSwitch){closeModal();openSession(id);return} // 切换：走 openSession，原会话归档、不复制
    // 关联：把当前未关联会话「转入」该买家，而不是复制过去
    archiveCurrent(); // 当前状态先存进 LOOSE
    const loose=S[LOOSE]||{chat:[],pins:[]};
    const s=S[id]||{chat:[],pins:[],mode:MODE,src:'',fromIntent:false};
    (loose.chat||[]).forEach(m=>{if(!(s.chat||[]).some(q=>q.text===m.text&&q.who===m.who&&q.t===m.t))s.chat.push(m)});
    (loose.pins||[]).forEach(p=>{if(!(s.pins||[]).some(q=>q.text===p.text))s.pins.push(p)});
    s.src=loose.src||s.src||'';s.mode=loose.mode||s.mode||MODE;s.fromIntent=false;
    S[id]=s;delete S[LOOSE]; // 已转入，清掉未关联副本
    ACTIVE=id;localStorage.setItem(K.a,id);save(K.s,S);
    CHAT=(s.chat||[]).slice();PINS=(s.pins||[]).slice();
    localStorage.setItem('latam_chat',JSON.stringify(CHAT));localStorage.setItem('latam_pins',JSON.stringify(PINS));
    resetBuyerFlow();$('src').value=s.src;setMode(s.mode);
    closeModal();renderStrip();show(1);
    note('当前会话已关联到「'+buyer(id).company+'」，未新建重复客户，消息已归入该买家。');
  };
}

/* ---------- 初始化 ---------- */
const legacyDraft=!ACTIVE&&!localStorage.getItem(K.s)?localStorage.getItem('latam_draft'):'';
seed();
// 页面刷新后：优先从活跃买家恢复；未关联时从 LOOSE 恢复，避免用全局空值覆盖真实消息
var ss=ACTIVE&&buyer(ACTIVE)?S[ACTIVE]:S[LOOSE];
if(ss){
  CHAT=(ss.chat||[]).slice();PINS=(ss.pins||[]).slice();
  $('src').value=ss.src||'';
  if(ss.mode){MODE=ss.mode;setMode(ss.mode)}
  localStorage.setItem('latam_chat',JSON.stringify(CHAT));
  localStorage.setItem('latam_pins',JSON.stringify(PINS));
}else if(legacyDraft){$('src').value=legacyDraft;archiveCurrent()}
setLayout('');
showView(location.hash==='#chat'?'chat':'buyers',false);
})();

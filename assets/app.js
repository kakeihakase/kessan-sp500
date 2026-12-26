
const cfg=window.SITE_CONFIG;let DATA=null,UPDATES=[],shown=100,currentField=null;
const $=s=>document.querySelector(s);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusLabel={analyzed:'分析済み',registered:'登録済み・未分析',empty:'枠のみ（未登録）'};
async function load(){
 try{
  const [d,u]=await Promise.all([fetch('data/companies.json').then(r=>r.json()),fetch('data/updates.json').then(r=>r.json())]);
  DATA=d;UPDATES=u.updates||[];init();
 }catch(e){$('#list').innerHTML='<div class="panel">データを読み込めませんでした。GitHub Pages等のWebサーバー経由で開いてください（file://ではJSON取得が制限されます）。</div>';}
}
function allCompanies(){return cfg.type==='fields'?DATA.fields.flatMap(f=>f.companies.map(c=>({...c,field:f.name,fieldId:f.id}))):DATA.companies;}
function init(){
 const cs=allCompanies(),an=cs.filter(c=>c.status==='analyzed').length,reg=cs.filter(c=>c.status!=='empty').length;
 $('#stats').innerHTML=[[cs.length.toLocaleString(),'企業枠'],[reg.toLocaleString(),'登録済み'],[an.toLocaleString(),'分析済み'],[(cs.length?(an/cs.length*100).toFixed(2):0)+'%','分析カバー率']].map(x=>`<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
 const groups=[...new Set(cs.map(c=>c.group).filter(Boolean))].sort();
 $('#group').innerHTML='<option value="">すべての分類</option>'+groups.map(g=>`<option>${esc(g)}</option>`).join('');
 ['q','status','group','sort'].forEach(id=>$('#'+id).addEventListener('input',()=>{shown=100;render();}));
 $('#more').onclick=()=>{shown+=100;render();};
 renderUpdates();render();
 const h=location.hash.match(/company=([^&]+)/);if(h)showCompany(decodeURIComponent(h[1]));
}
function filtered(){
 const q=$('#q').value.trim().toLowerCase(),st=$('#status').value,g=$('#group').value;
 let cs=allCompanies().filter(c=>(!st||c.status===st)&&(!g||c.group===g)&&(!q||JSON.stringify(c).toLowerCase().includes(q)));
 if($('#sort').value==='name')cs.sort((a,b)=>(a.name||'').localeCompare(b.name||'','ja'));
 if($('#sort').value==='analyzed')cs.sort((a,b)=>(a.status==='analyzed'?0:1)-(b.status==='analyzed'?0:1));
 return cs;
}
function render(){
 if(cfg.type==='fields'&&!$('#q').value&&!$('#status').value&&!$('#group').value&&!currentField){renderFields();return;}
 const cs=filtered();
 $('#count').textContent=cs.length.toLocaleString()+'件';
 $('#list').innerHTML=cs.slice(0,shown).map(c=>`<button class="card" onclick="showCompany('${esc(c.id)}')">
   <span class="badge ${c.status==='empty'?'todo':''}">${statusLabel[c.status]||esc(c.status)}</span>
   <h3>${esc(c.name||'未登録')}</h3><div class="meta">${esc(c.code||'コード未登録')}<br>${esc(c.field||c.group||'')}${c.rank?' ／ 分野内'+c.rank+'位':''}<br>${c.latestPeriod?'直近決算：'+esc(c.latestPeriod):'決算データ未登録'}</div></button>`).join('')||'<div class="panel">該当なし</div>';
 $('#more').classList.toggle('hidden',cs.length<=shown);
}
function renderFields(){
 const fs=[...DATA.fields].sort((a,b)=>b.companies.filter(c=>c.status==='analyzed').length-a.companies.filter(c=>c.status==='analyzed').length||b.companies.filter(c=>c.status!=='empty').length-a.companies.filter(c=>c.status!=='empty').length);$('#count').textContent=fs.length+'分野';
 $('#list').innerHTML=fs.slice(0,shown).map(f=>`<button class="card" onclick="openField('${esc(f.id)}')">
  <span class="badge ${f.name.includes('未登録')?'todo':''}">分野 ${esc(f.id)}</span><h3>${esc(f.name)}</h3>
  <div class="meta">シェア定義：${esc(f.shareDefinition||'未設定')}<br>トップ5登録：${f.companies.filter(c=>c.status!=='empty').length}/5社</div></button>`).join('');
 $('#more').classList.toggle('hidden',fs.length<=shown);
}
function openField(id){currentField=id;const f=DATA.fields.find(x=>x.id===id);$('#detail').innerHTML=`<div class="panel"><button class="secondary" onclick="backToList()">← 分野一覧へ</button><h2>${esc(f.name)}</h2><p class="muted">シェア定義：${esc(f.shareDefinition||'未設定')}／基準日：${esc(f.asOf||'未設定')}</p><div class="grid">${f.companies.map(c=>`<button class="card" onclick="showCompany('${esc(c.id)}')"><span class="badge ${c.status==='empty'?'todo':''}">${c.rank}位・${statusLabel[c.status]}</span><h3>${esc(c.name||'未登録')}</h3><div class="meta">${esc(c.code||'')}</div></button>`).join('')}</div></div>`;$('#detail').scrollIntoView({behavior:'smooth'});}
function backToList(){currentField=null;$('#detail').innerHTML='';render();}
function metricRows(c){
 const m=c.metrics||{};const opL=c.operatingProfitLabel?c.operatingProfitLabel+'（営業利益ではない）':'営業利益';const mgL=c.operatingMarginLabel?c.operatingMarginLabel+'（営業利益率ではない）':'営業利益率';const rows=[['売上高（営業収益・売上収益）',m.revenue],[opL,m.operatingProfit],[mgL,m.operatingMargin],['親会社帰属当期利益',m.netIncome],['自己資本比率',m.equityRatio],['営業キャッシュフロー',m.operatingCF],['投資キャッシュフロー',m.investingCF],['財務キャッシュフロー',m.financingCF],['現金及び現金同等物',m.cash],['代替指標（会社公表の営業利益）',m.operatingProfitAlternative],['CET1比率（代替指標）',m.cet1Ratio],['Solvency II比率（代替指標）',m.solvencyIIRatio]];
 return rows.filter(r=>r[1]).map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('');
}

function fmtNum(v){return v==null||v===''?'—':Number(v).toLocaleString('ja-JP',{maximumFractionDigits:2});}
function barChart(title,rows,key,unit){
 const vals=rows.map(r=>r[key]).filter(v=>typeof v==='number');
 if(!vals.length)return '';
 const max=Math.max(...vals.map(Math.abs),1),W=520,H=190,base=150,bw=70,gap=(W-80)/Math.max(rows.length,1);
 const bars=rows.map((r,i)=>{const v=r[key];if(typeof v!=='number')return '';const h=Math.max(2,Math.abs(v)/max*105),x=45+i*gap,y=v>=0?base-h:base;
  return `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${v>=0?'#1a7f4b':'#c0392b'}"></rect><text x="${x+bw/2}" y="${v>=0?y-6:y+h+16}" text-anchor="middle" font-size="12">${fmtNum(v)}</text><text x="${x+bw/2}" y="${H-8}" text-anchor="middle" font-size="12" fill="#667085">${esc(r.period||'')}</text>`;}).join('');
 return `<div class="chart"><h4>${esc(title)}（${esc(unit||'')}）</h4><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}の推移グラフ"><line x1="35" y1="${base}" x2="${W-10}" y2="${base}" stroke="#98a2b3"/>${bars}</svg></div>`;
}
function historySection(c){
 const h=(c.history||[]).filter(r=>r&&r.period);
 if(!h.length)return '<h3>過去3期の推移</h3><p class="muted">過去3期データは未登録です。決算短信・有価証券報告書等の一次資料で確認できた期から順に登録します。</p>';
 const unit=c.historyUnit||'';const opL=c.operatingProfitLabel?c.operatingProfitLabel+'（営業利益ではない）':'営業利益';const mgL=c.operatingMarginLabel?c.operatingMarginLabel+'（営業利益率ではない）':'営業利益率';
 const rows=h.map(r=>`<tr><td>${esc(r.period)}</td><td>${fmtNum(r.revenue)}</td><td>${fmtNum(r.operatingProfit)}</td><td>${r.operatingMargin==null?'—':fmtNum(r.operatingMargin)+'%'}</td><td>${fmtNum(r.netIncome)}</td><td>${r.equityRatio==null?'—':fmtNum(r.equityRatio)+'%'}</td><td>${fmtNum(r.operatingCF)}</td></tr>`).join('');
 return `<h3>過去3期の推移${unit?'（金額単位：'+esc(unit)+'）':''}</h3>
 <div class="charts">${barChart('売上高',h,'revenue',unit)}${barChart(opL,h,'operatingProfit',unit)}${barChart('営業CF',h,'operatingCF',unit)}${barChart(mgL,h,'operatingMargin','%')}</div>
 <div class="scroll"><table><tr><th>期</th><th>売上高</th><th>${esc(opL)}</th><th>${esc(mgL)}</th><th>当期利益</th><th>自己資本比率</th><th>営業CF</th></tr>${rows}</table></div>
 <p class="muted">${c.operatingProfitLabel?esc(c.operatingMarginLabel||'利益率')+'＝'+esc(c.operatingProfitLabel)+'÷売上高×100で、営業利益率ではありません。':'営業利益率＝営業利益÷売上高×100。'}自己資本比率は各社の開示値（親会社所有者帰属持分比率等、定義は出典参照）。銀行・保険等で営業利益が定義できない業態は省略しています。</p>`;
}

function showCompany(id){
 const c=allCompanies().find(x=>x.id===id);if(!c)return;location.hash='company='+encodeURIComponent(id);
 const peers=(c.peers||[]).map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.revenue||'—')}</td><td>${esc(p.operatingProfit||'—')}</td><td>${esc(p.operatingMargin||'—')}</td><td>${esc(p.equityRatio||'—')}</td><td>${esc(p.operatingCF||'—')}</td></tr>`).join('');
 const hist=UPDATES.filter(u=>u.companyId===id).map(u=>`<li>${esc(u.date)}：${esc(u.summary)}</li>`).join('');
 const src=(c.sources||[]).map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>（${esc(s.date||'')}）</li>`).join('');
 $('#detail').innerHTML=`<div class="panel"><button class="secondary" onclick="backToList()">← 一覧へ</button>
 <h2>${esc(c.name||'未登録の枠')}</h2><p class="meta">${esc(c.code||'')} ${esc(c.field||c.group||'')} ${c.rank?'／分野内'+c.rank+'位':''}<br>状態：${statusLabel[c.status]||esc(c.status)}／会計基準：${esc(c.accounting&&c.accounting!=='—'?c.accounting:'未登録')}／決算期：${esc(c.fiscalYearEnd||'未登録')}／直近決算：${esc(c.latestPeriod||'未登録')}</p>
 ${c.status==='empty'?'<div class="note">この枠は公式リスト取込待ちです。企業名・シェア・構成比率は推測で補わず、基準日付きの公式資料で登録します。</div>':''}
 <h3>企業概要</h3><p class="muted">${esc(c.overview||'未登録')}</p>
 <h3>決算指標（${esc(c.latestPeriod||'期間未登録')}）</h3><div class="scroll"><table><tr><th>項目</th><th>金額・比率</th></tr>${metricRows(c)}</table></div>
 ${historySection(c)}
 <h3>同業比較</h3>${peers?`<div class="scroll"><table><tr><th>企業</th><th>売上高</th><th>営業利益</th><th>営業利益率</th><th>自己資本比率</th><th>営業CF</th></tr>${peers}</table></div>`:'<p class="muted">未登録</p>'}
 <h3>解説</h3><p class="muted">${esc(c.commentary||'未登録')}</p>
 <h3>次回確認点</h3><p class="muted">${esc(c.nextCheck||'未登録')}</p>
 <h3>出典</h3>${src?`<ul>${src}</ul>`:'<p class="muted">未登録</p>'}
 <h3>この企業の更新履歴</h3>${hist?`<ul>${hist}</ul>`:'<p class="muted">まだありません</p>'}
 </div>`;$('#detail').scrollIntoView({behavior:'smooth'});
}
function renderUpdates(){
 $('#updates').innerHTML=UPDATES.length?UPDATES.map(u=>`<li><b>${esc(u.date)}</b> ${esc(u.companyName||'')}：${esc(u.summary)}</li>`).join(''):'<li>まだありません</li>';
}
load();

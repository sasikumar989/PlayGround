const industries=[
 {name:'Coffee Shop',type:'RETAIL',icon:'☕',cost:1200,base:35,margin:.42,color:'#8a6042'},
 {name:'Tech Startup',type:'TECHNOLOGY',icon:'💻',cost:2200,base:55,margin:.58,color:'#4d79c8'},
 {name:'Auto Repair',type:'AUTOMOTIVE',icon:'🔧',cost:1600,base:44,margin:.48,color:'#68727d'},
 {name:'Solar Farm',type:'ENERGY',icon:'⚡',cost:3000,base:76,margin:.62,color:'#e9ad35'},
 {name:'Restaurant',type:'HOSPITALITY',icon:'🍽',cost:1800,base:48,margin:.45,color:'#cf7553'},
 {name:'Real Estate',type:'PROPERTY',icon:'🏠',cost:2600,base:68,margin:.55,color:'#768b69'},
 {name:'Clothing Store',type:'FASHION',icon:'👕',cost:1400,base:38,margin:.50,color:'#a86b8d'},
 {name:'Farm',type:'AGRICULTURE',icon:'🌾',cost:900,base:28,margin:.40,color:'#86a75a'},
 {name:'Bio Lab',type:'HEALTH',icon:'🧬',cost:3500,base:88,margin:.65,color:'#5b9d94'},
 {name:'Game Studio',type:'ENTERTAINMENT',icon:'🎮',cost:2400,base:62,margin:.60,color:'#7a69b5'},
 {name:'Logistics',type:'TRANSPORT',icon:'🚚',cost:2000,base:52,margin:.52,color:'#b17a45'},
 {name:'Media Agency',type:'MEDIA',icon:'📣',cost:1700,base:46,margin:.53,color:'#b25a67'}
];
let state={cash:5000,reputation:12,businesses:[],day:1,paused:false,market:1,selected:null};
let save=localStorage.getItem('empireSave');if(save){try{state=JSON.parse(save)}catch(e){}}
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>'$'+Math.round(n).toLocaleString();
function profit(b){let ind=industries[b.ind];let demand=state.market;let worker=1+b.employees*.13;return ind.base*(1+b.level*.38)*b.capacity*.01*worker*demand*(.8+Math.random()*.2)}
function cost(b){let ind=industries[b.ind];return ind.base*(.32+b.level*.08)+b.employees*18}
function net(b){return profit(b)-cost(b)}
function render(){
 $('#cash').textContent=money(state.cash);$('#revenue').textContent=money(state.businesses.reduce((a,b)=>a+profit(b),0));$('#rep').textContent=state.reputation;
 $('#dayLabel').textContent=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][Math.floor((state.day-1)/30)%12]+' '+((state.day-1)%30+1);
 let list=$('#businessList');list.innerHTML='';
 state.businesses.forEach((b,i)=>{let ind=industries[b.ind];let el=document.createElement('div');el.className='business-item '+(state.selected===i?'active':'');el.innerHTML=`<div class="mini-icon">${ind.icon}</div><div class="info"><b>${ind.name}</b><small>Level ${b.level} · ${b.employees} staff</small></div><div class="item-profit">+${money(net(b))}</div>`;el.onclick=()=>selectBusiness(i);list.appendChild(el)});
 renderCity();renderDetail();updateGoal();
}
function renderCity(){let c=$('#cityBusinesses');c.innerHTML='';let spots=[[10,38],[25,10],[41,42],[58,10],[79,34],[47,72],[84,74],[12,76],[32,57],[63,54],[75,15],[8,15]];state.businesses.forEach((b,i)=>{let ind=industries[b.ind],p=spots[i%spots.length];let el=document.createElement('button');el.className='city-building '+(state.selected===i?'selected':'');el.style.left=p[0]+'%';el.style.top=p[1]+'%';el.style.background='#fff';el.title=ind.name;el.textContent=ind.icon;el.onclick=()=>selectBusiness(i);c.appendChild(el)})}
function selectBusiness(i){state.selected=i;render()}
function renderDetail(){let b=state.selected!==null?state.businesses[state.selected]:null;if(!b){$('#detailEmpty').classList.remove('hidden');$('#detail').classList.add('hidden');$('#detailName').textContent='Select a business';return}let ind=industries[b.ind];$('#detailEmpty').classList.add('hidden');$('#detail').classList.remove('hidden');$('#detailName').textContent=ind.name;$('#detailIcon').textContent=ind.icon;$('#detailType').textContent=ind.type;$('#detailLevel').textContent='LEVEL '+b.level;$('#detailRevenue').textContent=money(profit(b));$('#detailMargin').textContent=Math.round(ind.margin*100)+'%';$('#capacityLabel').textContent=b.capacity+' / 100';$('#capacityBar').style.width=b.capacity+'%';let upgrade=Math.round(ind.cost*(.7+b.level*.55));$('#upgradeBtn').innerHTML=`<span>Expand Business</span><strong>${money(upgrade)}</strong>`;$('#upgradeBtn').dataset.cost=upgrade;$('#employeeCost').textContent=money(18+b.employees*18)+' / day';$('#costLabel').textContent=money(cost(b))+'/day';$('#profitLabel').textContent=money(net(b))+'/day'}
function openModal(){let grid=$('#industryGrid');grid.innerHTML='';industries.forEach((ind,i)=>{let el=document.createElement('button');el.className='industry-option';el.innerHTML=`<div class="opt-icon">${ind.icon}</div><b>${ind.name}</b><span>${ind.type}</span><strong>${money(ind.cost)}</strong>`;el.onclick=()=>buyIndustry(i);grid.appendChild(el)});$('#modal').classList.remove('hidden')}
function buyIndustry(i){let ind=industries[i];if(state.cash<ind.cost)return toast('Not enough cash');state.cash-=ind.cost;state.businesses.push({ind:i,level:1,employees:2,capacity:65});state.selected=state.businesses.length-1;state.reputation+=2;$('#modal').classList.add('hidden');toast(ind.name+' opened!');render()}
function toast(t){let el=$('#toast');el.textContent=t;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1800)}
function updateGoal(){let goal=3,count=state.businesses.length;$('#goalText').textContent=count>=goal?'Portfolio complete!':'Build '+goal+' businesses ('+count+'/'+goal+')';$('#goalBar').style.width=Math.min(100,count/goal*100)+'%'}
$('#addBtn').onclick=openModal;$('#closeModal').onclick=()=>$('#modal').classList.add('hidden');$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').classList.add('hidden')};
$('#upgradeBtn').onclick=()=>{let b=state.businesses[state.selected];if(!b)return;let c=+$('#upgradeBtn').dataset.cost;if(state.cash<c)return toast('Not enough cash');state.cash-=c;b.level++;b.capacity=Math.min(100,b.capacity+12);state.reputation+=1;toast('Business expanded');render()};
$('#hireBtn').onclick=()=>{let b=state.businesses[state.selected];if(!b)return;if(state.cash<600)return toast('Not enough cash');state.cash-=600;b.employees++;b.capacity=Math.min(100,b.capacity+8);toast('New employee hired');render()};
$$('.tabs button').forEach(btn=>btn.onclick=()=>{$$('.tabs button').forEach(b=>b.classList.remove('active'));btn.classList.add('active');['upgrade','staff','finance'].forEach(t=>$('#tab'+t[0].toUpperCase()+t.slice(1)).classList.toggle('hidden',t!==btn.dataset.tab))});
$('#pauseBtn').onclick=()=>{state.paused=!state.paused;$('#pauseBtn').textContent=state.paused?'▶':'Ⅱ'};
$('#saveBtn').onclick=()=>{localStorage.setItem('empireSave',JSON.stringify(state));toast('Game saved')};
$('#resetBtn').onclick=()=>{if(!confirm('Reset your empire and start over?'))return;localStorage.removeItem('empireSave');state={cash:5000,reputation:12,businesses:[],day:1,paused:false,market:1,selected:null};toast('New empire started');render()};
let news=['Consumers are cautiously optimistic.','A new tax incentive boosts local growth.','Supply chains remain stable.','Investors are watching the technology sector.','Holiday demand is rising.'];
setInterval(()=>{if(state.paused)return;state.day++;state.cash+=state.businesses.reduce((a,b)=>a+net(b),0);if(state.day%7===0){state.market=.85+Math.random()*.35;$('#marketLabel').textContent=state.market>.1&&state.market>1?'MARKET BOOM':'MARKET OPEN';$('#newsText').textContent=news[Math.floor(Math.random()*news.length)]}render()},1400);
render();

const $ = id => document.getElementById(id);
let allBooks = [], currentPage = 1, pageSize = 30;
let DEFAULTS = {
  siteTitle: "我的藏書目錄", readLabel: "已閱讀",
  recentAddedTitle: "最近加入", recentReadTitle: "最近讀完",
  pageSize: "30", recentCount: "5", sort: "added"
};
const languageNames = {zho:"中文",chi:"中文",eng:"英文",jpn:"日文",kor:"韓文"};
const value = (b,k) => (b[k] || "").trim();
const splitTags = s => (s || "").split(/,\s*/).map(x=>x.trim()).filter(Boolean);
const safeDate = raw => { if(!raw)return ""; const d=new Date(raw.trim()); if(Number.isNaN(d.getTime()))return ""; return new Intl.DateTimeFormat("zh-TW",{year:"numeric",month:"2-digit",day:"2-digit"}).format(d); };
function getSettings(){try{return {...DEFAULTS,...JSON.parse(localStorage.getItem("calibre-booksite-v6-settings")||"{}")};}catch(_){return {...DEFAULTS};}}
function saveSettingsObject(s){try{localStorage.setItem("calibre-booksite-v6-settings",JSON.stringify(s));}catch(_){}}
function rememberSetting(k,v){try{localStorage.setItem("calibre-booksite-v6-"+k,String(v));}catch(_){}}
function getSetting(k,f){try{return localStorage.getItem("calibre-booksite-v6-"+k)||f;}catch(_){return f;}}
function addOptions(el,vals,formatter=x=>x){[...new Set(vals.filter(Boolean))].sort((a,b)=>a.localeCompare(b,"zh-Hant")).forEach(x=>{const o=document.createElement("option");o.value=x;o.textContent=formatter(x);el.appendChild(o);});}
function setStats(){ $("total-count").textContent=allBooks.length.toLocaleString();$("stat-total").textContent=allBooks.length.toLocaleString();$("stat-read").textContent=allBooks.filter(b=>value(b,"read_date")).length.toLocaleString();$("stat-platforms").textContent=new Set(allBooks.map(b=>value(b,"platform")).filter(Boolean)).size;$("stat-tags").textContent=new Set(allBooks.flatMap(b=>splitTags(value(b,"tags")))).size; }
function applySettings(){
 const s=getSettings(); document.title=s.siteTitle; $("site-title").textContent=s.siteTitle;
 $("stat-read-label").textContent=s.readLabel; $("read-filter").options[1].textContent=s.readLabel;
 $("recent-added-title").textContent=s.recentAddedTitle; $("recent-read-title").textContent=s.recentReadTitle;
}
function openBook(book){
 const dialog=$("book-dialog"),root=$("dialog-content");root.replaceChildren();
 const body=document.createElement("div");body.className="dialog-body";const coverCol=document.createElement("div");
 if(book.cover){const img=document.createElement("img");img.className="dialog-cover";img.src=book.cover;img.alt=value(book,"title");coverCol.appendChild(img);}else{const n=document.createElement("div");n.className="dialog-no-cover";n.textContent="尚無封面";coverCol.appendChild(n);}
 const details=document.createElement("div"),title=document.createElement("h2");title.className="dialog-title";title.textContent=value(book,"title")||"（未命名）";
 const author=document.createElement("div");author.className="dialog-author";author.textContent=value(book,"authors")||"作者未記載";
 const dl=document.createElement("dl");dl.className="detail-list";
 const fields=[["出版社",value(book,"publisher")],["ISBN",value(book,"isbn")],["出版日期",safeDate(value(book,"pubdate"))],["收藏平台",value(book,"platform")],["標籤",splitTags(value(book,"tags")).join("、")],["語言",value(book,"languages").split(",").map(x=>languageNames[x.trim()]||x.trim()).filter(Boolean).join("、")],["閱讀日期",safeDate(value(book,"read_date"))],["加入書庫",safeDate(value(book,"added"))],["評分",value(book,"rating")?`${"★".repeat(Math.max(0,Math.min(5,Number(value(book,"rating")))))}${"☆".repeat(Math.max(0,5-Math.min(5,Number(value(book,"rating")))))}`:""],["系列",value(book,"series")?`${value(book,"series")}${value(book,"series_index")?`（${value(book,"series_index")}）`:""}`:""],["格式",value(book,"formats").toUpperCase()]].filter(x=>x[1]);
 fields.forEach(([k,v])=>{const dt=document.createElement("dt");dt.textContent=k;const dd=document.createElement("dd");dd.textContent=v;dl.append(dt,dd);});
 details.append(title,author,dl);
 if(value(book,"comments")){const sec=document.createElement("section");sec.className="detail-comments";const h=document.createElement("h3");h.textContent="內容簡介／備註";const p=document.createElement("p");p.textContent=value(book,"comments");sec.append(h,p);details.appendChild(sec);}
 body.append(coverCol,details);root.appendChild(body);if(dialog.showModal)dialog.showModal();else dialog.setAttribute("open","open");
}
function addRecentList(targetId,books,dateKey){const root=$(targetId);root.replaceChildren();if(!books.length){const s=document.createElement("span");s.className="muted";s.textContent="目前沒有紀錄";root.appendChild(s);return;}
 books.forEach(book=>{const b=document.createElement("button");b.type="button";b.className="recent-item";const n=document.createElement("span");n.className="recent-title";n.textContent=value(book,"title");const d=document.createElement("span");d.className="recent-date";d.textContent=safeDate(value(book,dateKey));b.append(n,d);b.addEventListener("click",()=>openBook(book));root.appendChild(b);});}
function renderOverview(){const count=Number(getSettings().recentCount)||4;const added=[...allBooks].filter(b=>value(b,"added")).sort((a,b)=>value(b,"added").localeCompare(value(a,"added"))).slice(0,count);const read=[...allBooks].filter(b=>value(b,"read_date")).sort((a,b)=>value(b,"read_date").localeCompare(value(a,"read_date"))).slice(0,count);addRecentList("recent-added",added,"added");addRecentList("recent-read",read,"read_date");}
function filteredBooks(){
 const q=$("search").value.trim().toLocaleLowerCase(),p=$("platform-filter").value,t=$("tag-filter").value,l=$("language-filter").value,r=$("read-filter").value,s=$("sort").value;
 let list=allBooks.filter(b=>{const hay=[value(b,"title"),value(b,"authors"),value(b,"publisher"),value(b,"isbn"),value(b,"comments"),value(b,"tags"),value(b,"series")].join(" ").toLocaleLowerCase();const langs=value(b,"languages").split(",").map(x=>x.trim());return(!q||hay.includes(q))&&(!p||value(b,"platform")===p)&&(!t||splitTags(value(b,"tags")).includes(t))&&(!l||langs.includes(l))&&(!r||(r==="read"?!!value(b,"read_date"):!value(b,"read_date")));});
 list.sort((a,b)=>s==="author"?value(a,"authors").localeCompare(value(b,"authors"),"zh-Hant"):s==="added"?value(b,"added").localeCompare(value(a,"added")):s==="read"?value(b,"read_date").localeCompare(value(a,"read_date")):s==="rating"?Number(value(b,"rating")||0)-Number(value(a,"rating")||0):value(a,"title").localeCompare(value(b,"title"),"zh-Hant"));return list;
}
function makeCard(book){const b=document.createElement("button");b.type="button";b.className="book-card";const c=document.createElement("div");c.className="cover-box";
 if(book.cover){const img=document.createElement("img");img.loading="lazy";img.src=book.cover;img.alt=value(book,"title");c.appendChild(img);}else{const n=document.createElement("span");n.className="no-cover";n.textContent="尚無封面";c.appendChild(n);}
 const t=document.createElement("div");t.className="book-title";t.textContent=value(book,"title")||"（未命名）";const a=document.createElement("div");a.className="book-author";a.textContent=value(book,"authors");const m=document.createElement("div");m.className="book-meta";m.textContent=[value(book,"publisher"),value(book,"platform")].filter(Boolean).join(" · ");const pills=document.createElement("div");pills.className="pills";splitTags(value(book,"tags")).slice(0,3).forEach(tag=>{const x=document.createElement("span");x.className="pill";x.textContent=tag;pills.appendChild(x);});b.append(c,t,a,m,pills);b.addEventListener("click",()=>openBook(book));return b;}
function renderPagination(total){const root=$("pagination");root.replaceChildren();if(total<=1)return;const add=(label,p,disabled=false,active=false)=>{const b=document.createElement("button");b.type="button";b.className="page-btn"+(active?" active":"");b.textContent=label;b.disabled=disabled;b.addEventListener("click",()=>{currentPage=p;renderBooks(true);});root.appendChild(b);};add("‹",Math.max(1,currentPage-1),currentPage===1);let pages=total<=7?Array.from({length:total},(_,i)=>i+1):[1,...(currentPage>3?["…"]:[]),...Array.from({length:Math.min(5,total-2)},(_,i)=>Math.max(2,Math.min(total-5,currentPage-2))+i),...(currentPage<total-2?["…"]:[]),total];let seen=new Set();pages.forEach(p=>{if(p==="…"){const s=document.createElement("span");s.className="page-ellipsis";s.textContent="…";root.appendChild(s);}else if(!seen.has(p)){seen.add(p);add(String(p),p,false,p===currentPage);}});add("›",Math.min(total,currentPage+1),currentPage===total);}
function renderBooks(scroll=false){const list=filteredBooks(),pages=Math.max(1,Math.ceil(list.length/pageSize));currentPage=Math.min(currentPage,pages);const start=(currentPage-1)*pageSize,visible=list.slice(start,start+pageSize);$("result-count").textContent=`符合條件 ${list.length.toLocaleString()} 本`;$("page-summary").textContent=list.length?`顯示第 ${start+1}–${Math.min(start+pageSize,list.length)} 本，共 ${list.length} 本`:"目前沒有符合條件的書籍";const root=$("books");root.replaceChildren();const frag=document.createDocumentFragment();visible.forEach(b=>frag.appendChild(makeCard(b)));root.appendChild(frag);$("empty").hidden=list.length!==0;renderPagination(pages);if(scroll)$("library").scrollIntoView({behavior:"smooth",block:"start"});}
function resetPage(){currentPage=1;renderBooks();}
function fillSettingsForm(){const s=getSettings();$("setting-title").value=s.siteTitle;$("setting-read-label").value=s.readLabel;$("setting-recent-added").value=s.recentAddedTitle;$("setting-recent-read").value=s.recentReadTitle;$("setting-page-size").value=s.pageSize;$("setting-recent-count").value=s.recentCount;}
function saveSettings(){const s={siteTitle:$("setting-title").value.trim()||DEFAULTS.siteTitle,readLabel:$("setting-read-label").value.trim()||DEFAULTS.readLabel,recentAddedTitle:$("setting-recent-added").value.trim()||DEFAULTS.recentAddedTitle,recentReadTitle:$("setting-recent-read").value.trim()||DEFAULTS.recentReadTitle,pageSize:$("setting-page-size").value,recentCount:$("setting-recent-count").value};saveSettingsObject(s);applySettings();pageSize=Number(s.pageSize)||30;rememberSetting("page-size",pageSize);$("page-size").value=String(pageSize);renderOverview();resetPage();$("settings-saved").textContent="設定已儲存於這個瀏覽器。";}
async function loadPublicDefaults(){
 try{
  const response=await fetch("site-settings.json");
  if(!response.ok)throw Error("找不到 site-settings.json");
  const data=await response.json();
  DEFAULTS={
   siteTitle:String(data.siteTitle||"我的藏書目錄"),
   readLabel:String(data.readLabel||"已閱讀"),
   recentAddedTitle:String(data.recentAddedTitle||"最近加入"),
   recentReadTitle:String(data.recentReadTitle||"最近讀完"),
   pageSize:String([30,50,100].includes(Number(data.pageSize))?data.pageSize:30),
   recentCount:String([4,5,8,10].includes(Number(data.recentCount))?data.recentCount:5),
    sort:["title","author","added","read","rating"].includes(data.sort)?data.sort:"added"
  };
 }catch(error){
  console.warn("網站預設設定載入失敗，改用內建預設值。",error);
 }
}
function bindDialogBackdropClose(){
 const dialog=$("book-dialog");
 dialog.addEventListener("click",event=>{
  // Native dialog backdrop clicks target the dialog itself, not its contents.
  if(event.target===dialog) dialog.close();
 });
}

function removeEscapedNewlineArtifacts(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const remove=[];
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(/^(?:\\n)+$/.test(node.nodeValue.trim())) remove.push(node);
 }
 remove.forEach(node=>node.remove());
}
async function init(){
 removeEscapedNewlineArtifacts();
 await loadPublicDefaults();
 const saved=getSetting("page-size",getSettings().pageSize);
 pageSize=[30,50,100].includes(Number(saved))?Number(saved):Number(getSettings().pageSize);
 $("page-size").value=String(pageSize);
 const savedSort=getSetting("sort",getSettings().sort);if(["title","author","added","read","rating"].includes(savedSort))$("sort").value=savedSort;
 bindDialogBackdropClose();
 $("open-settings").addEventListener("click",()=>{fillSettingsForm();$("settings-saved").textContent="";$("settings-dialog").showModal();});
 $("save-settings").addEventListener("click",saveSettings);
 $("reset-settings").addEventListener("click",()=>{try{localStorage.removeItem("calibre-booksite-v6-settings");localStorage.removeItem("calibre-booksite-v6-page-size");localStorage.removeItem("calibre-booksite-v6-sort");}catch(_){}fillSettingsForm();saveSettings();$("settings-saved").textContent="已恢復網站發布者設定。";});
 try{
  const response=await fetch("books.json");
  if(!response.ok)throw Error("找不到 books.json");
  const data=await response.json();allBooks=data;
  applySettings();setStats();renderOverview();
  addOptions($("platform-filter"),data.map(b=>value(b,"platform")));
  addOptions($("tag-filter"),data.flatMap(b=>splitTags(value(b,"tags"))));
  addOptions($("language-filter"),data.flatMap(b=>value(b,"languages").split(",").map(x=>x.trim()).filter(Boolean)),x=>languageNames[x]||x);
  $("search").addEventListener("input",resetPage);
  ["platform-filter","tag-filter","language-filter","read-filter"].forEach(id=>$(id).addEventListener("change",resetPage));
  $("sort").addEventListener("change",()=>{rememberSetting("sort",$("sort").value);resetPage();});
  $("page-size").addEventListener("change",()=>{pageSize=Number($("page-size").value)||30;rememberSetting("page-size",pageSize);resetPage();});
  renderBooks();
 }catch(e){
  $("result-count").textContent="書目載入失敗";
  $("page-summary").textContent=e.message+"。請確認 books.json 與 index.html 位於同一資料夾。";
 }
}
init();
/* Shared room helpers for every page (plain script, loaded before each page's module).
   Room paths in Firebase: card tables rooms/<CODE>, board games rooms/b_<CODE>, party games rooms/p_<CODE>/g. */
(function(){
  const KINDS=[
    {kind:'cards', page:'index.html', path:c=>'rooms/'+c,       label:'card game'},
    {kind:'board', page:'board.html', path:c=>'rooms/b_'+c,     label:'board game'},
    {kind:'party', page:'party.html', path:c=>'rooms/p_'+c+'/g', label:'party game'},
  ];
  // Which kind of room is this code? Reads only the small "created" field of each candidate.
  // Returns {kind,page,label} for the newest matching room, or null.
  async function rnFindRoom(FB,db,c){
    const hits=await Promise.all(KINDS.map(async k=>{
      try{ const s=await FB.get(FB.ref(db,k.path(c)+'/created')); return s.exists()?{...k,created:+s.val()||0}:null; }catch(e){ return null; }
    }));
    const found=hits.filter(Boolean).sort((a,b)=>b.created-a.created);
    return found[0]||null;
  }
  // A new code must be free across all kinds of room, so one code always means one room.
  async function rnCodeTaken(FB,db,c){ return !!(await rnFindRoom(FB,db,c)); }
  // True while the phone keyboard is up (a text field has focus): don't rebuild the page then.
  function rnTyping(){ const a=document.activeElement; return !!a&&(a.tagName==='TEXTAREA'||a.tagName==='SELECT'||(a.tagName==='INPUT'&&!/^(button|checkbox|radio|range|submit)$/i.test(a.type))||a.isContentEditable); }
  // Keep what was already typed in the home-screen fields when the page is re-drawn.
  function rnKeep(id,fallback){ const el=document.getElementById(id); return el?el.value:fallback; }
  // "?room=ABCD&join=1" means: we were sent here from the home screen, join straight away.
  function rnAutoJoin(){ const q=new URLSearchParams(location.search); const c=(q.get('room')||'').trim().toUpperCase();
    if(q.get('join')!=='1'||c.length!==4) return null;
    let name=''; try{ name=JSON.parse(localStorage.getItem('rummyName'))||''; }catch(e){ name=localStorage.getItem('rummyName')||''; }
    return name?{code:c,name}:null; }
  window.rnFindRoom=rnFindRoom; window.rnCodeTaken=rnCodeTaken; window.rnTyping=rnTyping; window.rnKeep=rnKeep; window.rnAutoJoin=rnAutoJoin;
})();

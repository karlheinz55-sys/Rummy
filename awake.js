/* awake.js – keeps the screen on while a game is open (tablet and phones).
   Pages call RNAwake.want(true/false). Uses the Screen Wake Lock API where it exists,
   and falls back to a tiny silent looping video (older iPhones/iPads) started on a tap. */
(function(){
  if(window.RNAwake) return;
  var wanted=false, lock=null, busy=false, video=null;
  var VID='data:video/mp4;base64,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';
  var hasAPI=('wakeLock' in navigator) && navigator.wakeLock && typeof navigator.wakeLock.request==='function';

  function getVideo(){
    if(video) return video;
    video=document.createElement('video');
    video.setAttribute('playsinline',''); video.setAttribute('webkit-playsinline','');
    video.setAttribute('muted',''); video.muted=true; video.loop=true;
    video.setAttribute('aria-hidden','true'); video.setAttribute('tabindex','-1');
    video.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
    video.src=VID;
    /* keep it from ever reaching the end on browsers that ignore loop */
    video.addEventListener('timeupdate',function(){ if(video.currentTime>1.5) video.currentTime=0.1; });
    (document.body||document.documentElement).appendChild(video);
    return video;
  }
  function startVideo(){
    try{ var v=getVideo(); if(v.paused){ var p=v.play(); if(p&&p.catch) p.catch(function(){}); } }catch(e){}
  }
  function stopVideo(){ try{ if(video&&!video.paused) video.pause(); }catch(e){} }

  function acquire(){
    if(!wanted || document.visibilityState!=='visible') return;
    if(!hasAPI){ startVideo(); return; }
    if(lock || busy) return;
    busy=true;
    navigator.wakeLock.request('screen').then(function(l){
      busy=false; lock=l; stopVideo();
      l.addEventListener('release',function(){ if(lock===l) lock=null; });
      if(!wanted){ release(); }
    }).catch(function(){
      busy=false; startVideo();   /* blocked (e.g. needs a tap, or battery saver) – try the video way */
    });
  }
  function release(){
    var l=lock; lock=null;
    if(l){ try{ l.release(); }catch(e){} }
    stopVideo();
  }

  window.RNAwake={
    want:function(on){
      on=!!on;
      if(on===wanted){ if(on && !lock) acquire(); return; }
      wanted=on;
      if(on) acquire(); else release();
    },
    get active(){ return !!lock || !!(video && !video.paused); }
  };

  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='visible'){ if(lock && lock.released) lock=null; acquire(); }
  });
  /* Some browsers only allow the lock (or the video) after the player touches the screen. */
  ['pointerdown','touchend','click','keydown'].forEach(function(ev){
    document.addEventListener(ev,function(){ if(wanted && !lock) acquire(); },{capture:true,passive:true});
  });
})();

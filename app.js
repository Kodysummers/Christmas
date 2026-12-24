// Shared controls. The little tree switches the lights on and off.
const $ = selector => document.querySelector(selector);
const home = !!$('.home');
$('header').innerHTML = `
  <button id="tree" title="Toggle Christmas lights" aria-label="Toggle Christmas lights" aria-pressed="true"><svg width="29" height="34" viewBox="0 0 32 38" aria-hidden="true">
    <path d="M16 5L5 19h5L2 31h28l-8-12h5Z" fill="#477c56" stroke="#bde6bc" stroke-width="1.5"/>
    <path d="M16 0l1.7 4 4.4.3-3.5 3 1 4.4L16 9.3l-3.6 2.4 1-4.4-3.5-3 4.4-.3Z" fill="#ffd984"/>
    <path d="M16 32v5" stroke="#d8a45d" stroke-width="4"/>
    <g fill="#ffdb97"><circle cx="13" cy="16" r="2"/><circle cx="20" cy="22" r="2"/><circle cx="11" cy="26" r="2"/></g>
  </svg></button>
  <a class="family" href="index.html">Summers <i>’26</i></a>
  <nav><a href="gallery.html">Gallery</a><a href="letters.html">Letters</a></nav>
  <button id="snow" aria-label="Toggle snowfall">❄</button>`;
(home ? $('.family') : $('nav').children[$('.gallery') ? 0 : 1]).setAttribute('aria-current','page');
const sky = document.createElement('div');
sky.className = 'sky';
sky.setAttribute('aria-hidden','true');
document.body.append(sky);
// Little bulbs along the top respond to the tree button.
const lights=document.createElement('div');
lights.className='lights';
lights.setAttribute('aria-hidden','true');
lights.innerHTML='<i></i>'.repeat(24);
document.body.append(lights);
for(let i=0;i<74;i++){
  const flake = document.createElement('i');
  flake.style.cssText = 'left:'+Math.random()*100+'%;width:'+(1+Math.random()*4)+'px;animation-duration:'+(8+Math.random()*14)+'s;animation-delay:-'+Math.random()*22+'s';
  sky.append(flake);
}
function snow(on){
  sky.hidden = !on;
  $('#snow').setAttribute('aria-pressed',on);
}
snow(!matchMedia('(prefers-reduced-motion: reduce)').matches);
$('#snow').onclick = ()=>snow(sky.hidden);
$('#tree').onclick = ()=>{
  const off = document.body.classList.toggle('dim');
  $('#tree').setAttribute('aria-pressed',!off);
};

// A horizontal gesture should never prevent normal vertical scrolling.
function swipe(element, move){
  let x,y;
  element.ontouchstart = e=>{
    x=e.touches[0].clientX;
    y=e.touches[0].clientY;
  };
  element.ontouchend = e=>{
    const dx=x-e.changedTouches[0].clientX;
    if(Math.abs(dx)>Math.max(45,Math.abs(y-e.changedTouches[0].clientY))) move(Math.sign(dx));
  };
}
function closable(dialog){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close()};
}

// Photo pages share one viewer. Missing JPEGs get winter illustrations.
if (!$('#mail')) {
  const list = [...photos];
  const wrap = n=>(n+list.length)%list.length;
  function picture(item){
    const img = new Image();
    img.alt = item.alt || item.caption || 'Family photo '+item.file.slice(4);
    img.onerror=()=>{
      img.onerror=null;
      const number=Number(item.file.slice(4));
      img.src=number%2?'winter.svg':'night.svg';
      img.alt='Winter illustration for '+item.file;
      img.style.filter=['none','sepia(.25)','saturate(.65)','none','grayscale(.9)','sepia(.45)'][number%6];
      img.style.objectPosition=(number*37%90)+'% center';
      if(!item.caption && img.parentElement && img.parentElement.classList.contains('card')) img.parentElement.dataset.slot=item.file;
    };
    img.src='images/'+item.file+'.jpg';
    return img;
  }
  const viewer=document.createElement('dialog');
  viewer.id='viewer';
  viewer.innerHTML=`<button class="close" aria-label="Close photo">×</button>
    <div class="stage"></div><h2></h2><p></p>
    <button class="prev" aria-label="Previous photo">‹</button>
    <output></output><button class="next" aria-label="Next photo">›</button>`;
  document.body.append(viewer);
  closable(viewer);
  let current=0;
  function show(n){
    current=wrap(n);
    const item=list[current];
    $(".stage").textContent=""; $(".stage").append(picture(item));
    $('#viewer h2').textContent=item.caption;
    $('#viewer p').textContent=item.note;
    $('output').textContent=(current+1)+' / '+list.length;
    if(!viewer.open) viewer.showModal();
    viewer.scrollTop=0;
  }
  $('#viewer .prev').onclick=()=>show(current-1);
  $('#viewer .next').onclick=()=>show(current+1);
  swipe(viewer,d=>show(current+d));
  function card(n){
    const item=list[n];
    const button=document.createElement('button');
    button.className='card';
    // Vary the prints like a stack of photos laid out by hand.
    const tilt=[-2,1.2,-.6,2.5,.4,-1.5,.8,-2.2,1.7,.5,-.8];
    button.style.setProperty('--tilt',tilt[n%tilt.length]+'deg');
    const image=picture(item);
    image.loading='lazy';
    image.decoding='async';
    image.draggable=false;
    button.append(image);
    if(item.caption && !home){
      const title=document.createElement('span');
      title.textContent=item.caption;
      button.append(title);
    }
    button.onclick=()=>show(n);
    return button;
  }
  // The strip is one continuous row. Let phones and trackpads scroll it natively.
  const strip=$('#slider');
  function slide(direction){
    const step=strip.children[1].offsetLeft-strip.children[0].offsetLeft;
    strip.scrollBy({left:direction*step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  document.addEventListener('keydown',e=>{
    const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    if(!d || (!viewer.open && !home)) return;
    e.preventDefault();
    if(viewer.open) show(current+d);
    else slide(d);
  });
  if(home){
    strip.append(...list.map((_,i)=>card(i)));
    const back=$('section .prev'), next=$('section .next');
    back.onclick=()=>slide(-1);
    next.onclick=()=>slide(1);
    function updateArrows(){
      back.disabled=strip.scrollLeft<1;
      next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
    }
    strip.addEventListener('scroll',updateArrows,{passive:true});
    window.addEventListener('resize',updateArrows);
    updateArrows();
    // Desktop mouse wheels can travel along the strip, then resume scrolling the page.
    strip.addEventListener('wheel',event=>{
      if(event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
      if(event.deltaY>0 ? next.disabled : back.disabled) return;
      event.preventDefault();
      strip.scrollLeft+=event.deltaY*(event.deltaMode===1?16:1);
    },{passive:false});
  } else {
    const render=()=>{ $("#album").textContent=""; $("#album").append(...list.map((_,i)=>card(i))); };
    render();
    $('#mix').onclick=()=>{
      for(let i=list.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [list[i],list[j]]=[list[j],list[i]];
      }
      render();
    };
  }
} else {
  // Simple password check for the Christmas surprise. This does not protect private information.
  const dialog=$('#letter'), form=$('form'), paper=$('article');
  let name;
  closable(dialog);
  dialog.onclose=()=>{
    form.reset();
    form.hidden=false;
    paper.hidden=true;
    paper.textContent="";
    $('form p').textContent='';
    $('.unlock').disabled=false;
  };
  for(const recipient of Object.keys(letters)){
    const envelope=document.createElement('button');
    // Individual paper, angle, and stamp for each envelope.
    const index=$('#mail').children.length;
    const stamps=['❄','✶','♠','❧','☾','♥','✹','❅','♡'];
    envelope.style.setProperty('--angle',[-2,1,.4,-1.2,1.7,-.5,1.3,-1.6,.7][index]+'deg');
    envelope.innerHTML='<i>To</i> <span>'+recipient+'</span><b aria-hidden="true">'+stamps[index]+'</b>';
    envelope.onclick=()=>{
      name=recipient;
      $('form h2').textContent='For '+name;
      dialog.showModal();
      $('input').focus();
    };
    $('#mail').append(envelope);
  }
  // Allow lowercase letters and optional dashes so the slips are easy to type.
  function normalize(value){
    return value.toUpperCase().replace(/[\s-]/g,'');
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const letter=letters[name];
    if(normalize($('input').value)!==normalize(letter.password)){
      $('form p').textContent='Check your name and password, then try again.';
      $('input').select();
      return;
    }
    form.hidden=true;
    form.reset();
    paper.innerHTML='<small>❦ &nbsp; Christmas 2026 &nbsp; ❦</small><h2>Dear '+name+',</h2><p></p><em>With love,<br>Kody</em>';
    $('article p').textContent=letter.message;
    paper.hidden=false;
    dialog.scrollTop=0;
    $('.close').focus();
  };
}

const narrator = window.speechSynthesis;
const article = document.querySelector('.study article');
if (narrator && window.SpeechSynthesisUtterance && Intl.Segmenter && article) {
  const controls = document.querySelector('.listen');
  const [toggle,stop] = controls.querySelectorAll('button');
  const status = controls.querySelector('span');
  const sentences = [];
  const segmenter = new Intl.Segmenter('en',{granularity:'sentence'});
  for (const block of article.querySelectorAll('h1,h2,p')) {
    if (block.querySelector('time')) continue;
    const fragments = document.createDocumentFragment();
    for (const {segment} of segmenter.segment(block.textContent)) {
      const span = document.createElement('span');
      span.textContent = segment;
      sentences.push(span);
      fragments.append(span);
    }
    block.replaceChildren(fragments);
  }
  let index = 0;
  let current;
  let playing = false;
  function reset(message='') {
    playing=false;
    current=null;
    narrator.cancel();
    sentences[index]?.classList.remove('reading');
    index=0;
    toggle.textContent='Listen to article';
    stop.hidden=true;
    status.textContent=message;
  }
  function read() {
    const line = sentences[index];
    if (!line) return reset('Finished');
    const speech = new SpeechSynthesisUtterance(line.textContent.trim());
    current=speech;
    speech.lang='en-US';
    speech.onstart=()=>{
      if (speech!==current) return;
      line.classList.add('reading');
      status.textContent=(index+1)+' / '+sentences.length;
      const box=line.getBoundingClientRect();
      if (box.top < controls.getBoundingClientRect().bottom+8 || box.bottom > innerHeight-90)
        line.scrollIntoView({block:'center'});
    };
    speech.onend=()=>{
      if (current!==speech) return;
      line.classList.remove('reading');
      index++;
      read();
    };
    speech.onerror=()=>{
      if(current===speech) reset('Voice unavailable on this device');
    };
    narrator.speak(speech);
  }
  function pauseReading(){
    playing=false;
    narrator.pause();
    toggle.textContent='Resume';
  }
  toggle.onclick=()=>{
    if(playing) return pauseReading();
    playing=true;
    toggle.textContent='Pause';
    stop.hidden=false;
    if(current) narrator.resume();
    else {
      status.textContent='Starting…';
      narrator.resume();
      read();
    }
  };
  stop.onclick=()=>reset();
  document.querySelector('.view-switch button:last-child').addEventListener('click',()=>{
    if(playing) pauseReading();
  });
  window.addEventListener('pagehide',()=>{if(current) reset();});
  controls.hidden=false;
}

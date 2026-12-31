const scene = document.querySelector('.pipeline-scene');
const canvas = scene.querySelector('canvas');
const context = canvas.getContext('2d');
const stageButtons = [...scene.querySelectorAll('[data-scene-step]')];
const legend = scene.querySelector('.scene-detail');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const captions = [
  'Collect signals from website visits, forms and sales calls.',
  'Match signals to an account and keep the evidence visible.',
  'Prioritize the deal and give the rep a next step to review.'
];

if (context) createScene();

const cover = document.querySelector('#top .cover');
const meadow = cover.querySelector('.meadow-film');
const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
cover.addEventListener('pointermove',event=>{
  if(!finePointer.matches || reducedMotion.matches ||
     document.body.classList.contains('paused') || event.pointerType==='touch') return;
  const bounds=cover.getBoundingClientRect();
  meadow.style.setProperty('--meadow-x',((event.clientX-bounds.left)/bounds.width-.5)*12+'px');
  meadow.style.setProperty('--meadow-y',((event.clientY-bounds.top)/bounds.height-.5)*12+'px');
},{passive:true});
cover.addEventListener('pointerleave',resetMeadow);
new MutationObserver(()=>{
  if(document.body.classList.contains('paused')) resetMeadow();
}).observe(document.body,{attributes:true,attributeFilter:['class']});

function resetMeadow(){
  meadow.style.removeProperty('--meadow-x');
  meadow.style.removeProperty('--meadow-y');
}

function createScene() {
  const stages = [-2.4, 0, 2.4];
  const chipColors = ['#b8ec9f', '#93dfc5', '#f8d891'];
  const faces = [[0, 1, 2, 3], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 6, 5]];
  const platformColors = ['#315b42', '#244632', '#1d3a2b', '#1c362d', '#42684d', '#152b23'];
  const lanes = Array.from({ length: 3 }, (_, lane) =>
    Array.from({ length: 51 }, (_, i) => route(i / 50, lane))
  );
  let width, height, scale, frame = 0, lastTime = 0, elapsed = 0;
  let activeStage = 0, inView = true, yaw = -.55, pitch = .49;
  let targetYaw = yaw, targetPitch = pitch;

  function route(progress, lane) {
    const x = -4.25 + progress * 8.5;
    const z = (lane - 1) * (1.12 - .71 * progress) + .14 * Math.sin(progress * 7 + lane);
    return [x, .35 + .12 * Math.sin(progress * 9 + lane), z];
  }

  function project([x, y, z]) {
    const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
    const vertical = y * Math.cos(pitch) - depth * Math.sin(pitch);
    const distance = depth * Math.cos(pitch) + y * Math.sin(pitch);
    const perspective = 11 / (11 - distance);
    return [width * .51 + horizontal * scale * perspective, height * .53 - vertical * scale * perspective, distance];
  }

  function path(points, stroke, lineWidth = 1, fill) {
    if (!points.length) return;
    context.beginPath();
    points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    if (fill) {
      context.closePath();
      context.fillStyle = fill;
      context.fill();
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = lineWidth;
      context.stroke();
    }
  }

  function cuboid(x, y, z, spread, tall, deep) {
    const top = [
      [x-spread,y,z-deep], [x+spread,y,z-deep],
      [x+spread,y,z+deep], [x-spread,y,z+deep]
    ];
    const corners = [...top, ...top.map(([a,b,c])=>[a,b-tall,c])].map(project);
    return faces.map((face, index) => ({
      points: face.map(i=>corners[i]),
      fill: platformColors[index]
    }));
  }

  function dot(point, radius, color) {
    const [x,y] = project(point);
    context.beginPath();
    context.arc(x,y,radius,0,Math.PI*2);
    context.fillStyle=color;
    context.fill();
  }

  function draw() {
    if (!width || !height) return;
    context.clearRect(0,0,width,height);
    const glow = context.createRadialGradient(width*.62,height*.49,0,width*.56,height*.54,width*.58);
    glow.addColorStop(0,'#255c515f');
    glow.addColorStop(1,'#0a172600');
    context.fillStyle=glow;
    context.fillRect(0,0,width,height);

    for(let k=-6;k<=6;k++){
      path([project([k,-.72,-5]),project([k,-.72,5])], '#83cbb427');
      path([project([-6,-.72,k]),project([6,-.72,k])], '#83cbb427');
    }

    const surfaces = stages.flatMap(x=>[
      ...cuboid(x,-.03,0,1.02,.22,.94),
      ...cuboid(x,-.31,0,1.12,.12,1.02)
    ]);
    surfaces.sort((a,b)=>meanDepth(a.points)-meanDepth(b.points));
    for (const face of surfaces) path(face.points,'#77b6a979',.8,face.fill);

    stages.forEach((x,index)=>{
      const color=chipColors[index];
      const strong=index===activeStage;
      const top=[
        [x-.84,.03,-.78], [x+.84,.03,-.78], [x+.84,.03,.78],
        [x-.84,.03,.78], [x-.84,.03,-.78]
      ].map(project);
      path(top,strong?color:'#92b8a77a',strong?1.9:1,strong?'#33726084':'#163d3e86');
      for(let j=0;j<3;j++){
        const row=-.36+j*.36;
        path([project([x-.62,.045,row]),project([x-.34,.045,row])],color,1.3);
        dot([x+.53,.05,row],strong?2:1.2,color);
      }
    });

    lanes.forEach((lane,index)=>{
      const color=chipColors[index];
      const points=lane.map(project);
      path(points,color+'38',5);
      path(points,color+'b5',1);
      for (let i=0;i<3;i++){
        const point=route((elapsed*(.20+index*.046)+i/3+index*.097)%1,index);
        dot(point,6,color+'40');
        dot(point,2.4,color);
      }
    });
  }

  function meanDepth(points) {
    return points.reduce((sum,point)=>sum+point[2],0)/points.length;
  }
  function resize() {
    const bounds=canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    width=bounds.width;
    height=bounds.height;
    scale=Math.min(width/9.7,height/5.3);
    const pixelRatio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*pixelRatio);
    canvas.height=Math.round(height*pixelRatio);
    context.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    draw();
  }
  function tick(time) {
    frame=0;
    if (!shouldAnimate()) return;
    if(lastTime) elapsed+=Math.min((time-lastTime)/1000,.05);
    lastTime=time;
    yaw+=(targetYaw-yaw)*.065;
    pitch+=(targetPitch-pitch)*.065;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function shouldAnimate() {
    return inView && !document.hidden && !reducedMotion.matches &&
      !document.body.classList.contains('paused') &&
      !document.documentElement.classList.contains('agent-open');
  }
  function sync() {
    if (shouldAnimate()) {
      if (!frame) frame=requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frame);
    frame=0;
    lastTime=0;
    draw();
  }
  function resetCamera() {
    targetYaw=-.55;
    targetPitch=.49;
  }

  stageButtons.forEach((button,index)=>button.addEventListener('click',()=>{
    activeStage=index;
    stageButtons.forEach((item,current)=>item.setAttribute('aria-pressed',String(current===index)));
    legend.textContent=captions[index];
    draw();
  }));
  canvas.addEventListener('pointermove',event=>{
    if (event.pointerType==='touch' || !shouldAnimate()) return;
    const box=canvas.getBoundingClientRect();
    targetYaw=-.55+((event.clientX-box.left)/box.width-.5)*.42;
    targetPitch=.49+((event.clientY-box.top)/box.height-.5)*.22;
  },{passive:true});
  canvas.addEventListener('pointerleave',resetCamera);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()}).observe(scene);
  const observer=new MutationObserver(sync);
  for(const element of [document.body,document.documentElement]){
    observer.observe(element,{attributes:true,attributeFilter:['class']});
  }
  document.addEventListener('visibilitychange',sync);
  reducedMotion.addEventListener('change',sync);
  resize();
  sync();
}

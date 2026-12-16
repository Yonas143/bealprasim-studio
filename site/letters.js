// The canvas shapes are decorative. All navigation stays in the HTML.
(async () => {
  if (!window.Matter) return;
  const {Bodies, Body, Composite, Engine, Constraint, Sleeping} = window.Matter;
  const stage = document.querySelector('.stage'), board = stage.querySelector('.board');
  const note = stage.querySelector('.drag-note'), status = document.getElementById('play-status');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const glyphs = Array.from('BEALPRASIM');
  const face = new Image();
  face.src = 'assets/smile.svg';
  face.draggable = false;
  await Promise.all([document.fonts.load('400 200px Anton'),face.decode()]);
  const engine = Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:6});
  engine.gravity.y = 1.35;
  const world = engine.world;
  let w,h,items,frame,drag,layout,previous,deadline;
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '400 320px Anton';
  const dimensions = glyphs.map(char=>{
    const m = measure.measureText(char);
    return {w:m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
            h:m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
            x:m.actualBoundingBoxLeft,y:m.actualBoundingBoxAscent};
  });
  function makeLetter(idx,width,height){
    const el = document.createElement('canvas'), ctx = el.getContext('2d');
    const d = dimensions[idx], scale = Math.min(3,Math.max(2,devicePixelRatio));
    el.width = Math.ceil(width*scale); el.height = Math.ceil(height*scale);
    ctx.font = measure.font;
    ctx.scale(el.width/(d.w+8),el.height/(d.h+8));
    ctx.lineWidth=7; ctx.fillStyle=ctx.strokeStyle='#fafafa';ctx.lineJoin='round';
    ctx.strokeText(glyphs[idx],d.x+4,d.y+4);
    ctx.fillText(glyphs[idx],d.x+4,d.y+4);
    return el;
  }

  // Calculate adjacent glyph spacing using the separating axes of the tilted rectangles.
  function distance(a,b){
    let min = Infinity;
    for (const t of [a.angle,b.angle,a.angle+Math.PI/2,b.angle+Math.PI/2]){
      if(Math.abs(Math.cos(t)) < .0001)continue;
      const extent = box => (box.width*Math.abs(Math.cos(t-box.angle))+Math.abs(Math.sin(t-box.angle)))/2;
      const gap = (extent(a)+extent(b)+.018)/Math.abs(Math.cos(t)) - (b.y-a.y)*Math.tan(t);
      min = Math.min(min,gap);
    }
    return min;
  }
  function line(start,end,rot,offset){
    const row=[];
    for(let i=start;i<end;i++){
      const d=dimensions[i], idx=i-start;
      const tile = {idx:i,width:(d.w+8)/(d.h+8),angle:rot[idx]*Math.PI/180,y:offset[idx],x:0};
      if(idx)tile.x=row[idx-1].x+distance(row[idx-1],tile);
      row.push(tile);
    }
    const radius = item => (item.width*Math.abs(Math.cos(item.angle))+Math.abs(Math.sin(item.angle)))/2;
    const span = radius(row[0])+row.at(-1).x+radius(row.at(-1));
    row.forEach(item=>item.x+=radius(row[0])-span/2);
    return {span,row};
  }
  function compose(){
    const mobile = w<765 && h>w*.74;
    const rows = mobile ? [
      line(0,4,[-15,6,-7,11],[.06,-.12,-.04,.06]),
      line(4,10,[-6,9,-8,-13,5,12],[.04,-.07,.08,-.02,.08,-.01])
    ] : [line(0,10,[-17,6,-8,-14,13,6,-10,12,19,-8],[.12,-.06,.04,.13,-.19,-.03,.16,-.055,.08,-.02])];
    const unit = Math.min((mobile?.923:.948)*w/Math.max(...rows.map(row=>row.span)),h/(mobile?3.32:2.45));
    const baseline = h*(mobile?.55:.538);
    const output = [];
    for(const [index,{row}] of rows.entries()){
      for(const a of row)output.push({angle:a.angle,x:w/2+(a.x-(mobile&&index===0?.345:0))*unit,y:baseline+(a.y+(mobile?(index-.5)*1.27:0))*unit,width:a.width*unit,height:unit});
    }
    const size = unit*(mobile?.83:.64), anchor=output[mobile?3:7];
    output.push({x:anchor.x+unit*(mobile?.793:.13),y:anchor.y-unit*(mobile?.12:.867),width:size,height:size,angle:mobile?.28:.35});
    note.style.left = Math.max(10,output[1].x-unit*.11)+'px';
    note.style.top = Math.max(8,output[1].y-unit*.59-note.offsetHeight)+'px';
    return output;
  }
  function position(item){
    const {body,el,width,height}=item;
    el.style.transform='translate3d('+(body.position.x-width/2)+'px,'+(body.position.y-height/2)+'px,0) rotate('+body.angle+'rad)';
  }
  function stopDrag(){
    if(!drag) return;
    drag.el.classList.remove('grab');
    Composite.remove(world,drag.spring);
    drag=null;
  }
  function stop(){
    stopDrag();cancelAnimationFrame(frame);frame=0;
    for(const a of items||[])a.el.getAnimations().forEach(animation=>animation.cancel());
  }
  let firstDraw=true;
  function resize(){
    if(board.clientWidth===w && board.clientHeight===h)return;
    stop();
    w=board.clientWidth;h=board.clientHeight;
    stage.classList.add('ready');stage.classList.remove('played');
    board.replaceChildren();
    Composite.clear(world,false);
    Engine.clear(engine);
    layout=compose();
    const wall = {isStatic:true,friction:.55};
    Composite.add(world,[Bodies.rectangle(w/2,h+100,w+400,200,wall),Bodies.rectangle(w/2,-100,w+400,200,wall),Bodies.rectangle(-100,h/2,200,h,wall),Bodies.rectangle(w+100,h/2,200,h,wall)]);
    items=layout.map(({x,y,angle,width,height},i)=>{
      const round = i===glyphs.length;
      const el=round ? face : makeLetter(i,width,height);
      el.style.width=width+'px';el.style.height=height+'px';board.append(el);
      const opts={angle,restitution:.33,friction:.6,frictionAir:.018,slop:.05,sleepThreshold:45};
      const body=round?Bodies.circle(x,y,width/2,opts):Bodies.rectangle(x,y,width,height,opts);
      Composite.add(world,body);
      const item={el,body,width,height};
      position(item);
      if(firstDraw && !reduce.matches){
        const target=el.style.transform;
        const drop = Math.min(h*.23, height*.95);
        el.animate([
          {transform:target+' translateY(-'+drop+'px) rotate('+(i%2?-8:10)+'deg)',opacity:0},
          {offset:.23,opacity:1},
          {offset:.66,transform:target+' translateY(6px) rotate(1deg)'},
          {offset:.86,transform:target+' translateY(-3px)'},
          {transform:target}
        ],{duration:480,delay:i*22,easing:'cubic-bezier(.32,.14,.56,1)',fill:'backwards'});
      }
      el.addEventListener('pointerdown',e=>begin(e,item));
      return item;
    });
    firstDraw=false;
  }
  function animate(t){
    if(!frame)return;
    // Fixed small substeps keep thin letters inside the stage during quick throws.
    const dt = Math.min(36,t-previous);
    if(dt>0){
      const steps = Math.ceil(dt/9);
      for(let j=0;j<steps;j++)Engine.update(engine,dt/steps);
      previous=t;
    }
    for(const item of items)position(item);
    if(!drag && (items.every(i=>i.body.isSleeping)||t>deadline))frame=0;
    else frame=requestAnimationFrame(animate);
  }
  function run(){
    deadline=performance.now()+8000;
    if(frame)return;
    previous=performance.now();frame=requestAnimationFrame(animate);
  }
  function begin(e,{el,body}){
    if(e.button!==0||drag)return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.add('grab');
    const bounds = board.getBoundingClientRect();
    const point = {x:e.clientX-bounds.left,y:e.clientY-bounds.top};
    const spring=Constraint.create({bodyB:body,pointB:{x:point.x-body.position.x,y:point.y-body.position.y},pointA:point,length:0,stiffness:.24,damping:.21});
    drag={el,spring,pointer:e.pointerId,bounds};
    Composite.add(world,spring);
    stage.classList.add('played');
    items.forEach(a=>{a.el.getAnimations().forEach(anim=>anim.cancel());Sleeping.set(a.body,false)});
    run();
  }
  board.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.pointer)return;
    drag.spring.pointA.x=Math.max(0,Math.min(w,e.clientX-drag.bounds.left));
    drag.spring.pointA.y=Math.max(0,Math.min(h,e.clientY-drag.bounds.top));
  };
  board.onlostpointercapture=board.onpointerup=board.onpointercancel=e=>{
    if(!drag||e.pointerId!==drag.pointer)return;
    stopDrag();run();
  };
  function arrange(next){
    stop();
    for(const [i,item] of items.entries()){
      const prev=getComputedStyle(item.el).transform;
      const b=item.body;
      Body.setPosition(b,next[i]);
      Body.setAngle(b,next[i].angle);
      Body.setVelocity(b,{x:0,y:0});
      Body.setAngularVelocity(b,0);Sleeping.set(b,false);
      position(item);
      if(!reduce.matches && prev!=='none')item.el.animate([{transform:prev},{transform:item.el.style.transform}],{duration:440,easing:'cubic-bezier(.16,.8,.2,1)'});
    }
  }
  document.getElementById('reset').onclick=()=>{
    arrange(layout);stage.classList.remove('played');
    status.textContent='Letters reset to Bealprasim.';
  };
  document.getElementById('throw').onclick=()=>{
    stage.classList.add('played');
    status.textContent='Letters shuffled. Reset restores Bealprasim.';
    if(reduce.matches){
      const mirrored=layout.map((point,i)=>({...point,angle:-point.angle,x:w-point.x}));
      arrange(items[0].body.position.x>w/2?layout:mirrored);
      return;
    }
    stopDrag();
    for(const {body,el} of items){
      el.getAnimations().forEach(anim=>anim.cancel());
      Sleeping.set(body,false);
      Body.setVelocity(body,{x:(Math.random()-.5)*Math.min(23,w*.022),y:-Math.random()*Math.min(18,h*.04)-4});
      Body.setAngularVelocity(body,(Math.random()-.5)*.35);
    }
    run();
  };
  document.querySelector('.play').hidden=false;
  resize();new ResizeObserver(resize).observe(board);
})().catch(()=>document.querySelector('.stage').classList.remove('ready'));

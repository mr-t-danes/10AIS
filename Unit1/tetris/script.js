const COLS = 10;
const ROWS = 20;
const BLOCK = 24; // pixel size

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = COLS * BLOCK;
canvas.height = ROWS * BLOCK;

const nextCanvas = document.getElementById('next');
const nctx = nextCanvas.getContext('2d');

const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const startBtn = document.getElementById('start');
const pauseBtn = document.getElementById('pause');
const soundBtn = document.getElementById('sound');

let arena = createMatrix(COLS, ROWS);
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let gameOver = false;
let paused = false;
let soundOn = true;

const colors = [null,'#00f0ff','#00ff90','#ff4dff','#ffd24d','#6f6cff','#ff6f6f','#4dffff'];

function createMatrix(w,h){
	const m = [];
	for(let y=0;y<h;y++) m.push(new Array(w).fill(0));
	return m;
}

const pieces = 'TJLOSZI';
function createPiece(type){
	switch(type){
		case 'T': return [[0,0,0],[1,1,1],[0,1,0]];
		case 'J': return [[2,0,0],[2,2,2],[0,0,0]];
		case 'L': return [[0,0,3],[3,3,3],[0,0,0]];
		case 'O': return [[4,4],[4,4]];
		case 'S': return [[0,5,5],[5,5,0],[0,0,0]];
		case 'Z': return [[6,6,0],[0,6,6],[0,0,0]];
		case 'I': return [[0,0,0,0],[7,7,7,7],[0,0,0,0],[0,0,0,0]];
	}
}

const player = {
	pos:{x:0,y:0},
	matrix:null,
	next:null,
	score:0,
	lines:0,
	level:1
};

function reset(){
	player.matrix = player.next || createPiece(pieces[pieces.length*Math.random()|0]);
	player.next = createPiece(pieces[pieces.length*Math.random()|0]);
	player.pos.y = 0;
	player.pos.x = (COLS/2 | 0) - (player.matrix[0].length/2 | 0);
	if(collide(arena,player)){
		arena.forEach(row => row.fill(0));
		player.score = 0; player.lines = 0; player.level = 1;
		dropInterval = 1000; gameOver = true;
	}
}

function collide(arena,player){
	const m = player.matrix; const o = player.pos;
	for(let y=0;y<m.length;y++){
		for(let x=0;x<m[y].length;x++){
			if(m[y][x]!==0 && (arena[y+o.y] && arena[y+o.y][x+o.x])!==0) return true;
		}
	}
	return false;
}

function merge(arena,player){
	player.matrix.forEach((row,y)=>{
		row.forEach((val,x)=>{ if(val!==0) arena[y+player.pos.y][x+player.pos.x]=val; });
	});
}

function rotate(matrix,dir){
	for(let y=0;y<matrix.length;y++){
		for(let x=0;x<y;x++){
			[matrix[x][y],matrix[y][x]]=[matrix[y][x],matrix[x][y]];
		}
	}
	if(dir>0) matrix.forEach(row=>row.reverse()); else matrix.reverse();
}

function playerDrop(){
	player.pos.y++;
	if(collide(arena,player)){
		player.pos.y--;
		merge(arena,player);
		sweep();
		reset();
	}
	dropCounter = 0;
}

function sweep(){
	let rowCount=0;
	outer: for(let y=arena.length-1;y>=0;y--){
		for(let x=0;x<arena[y].length;x++) if(arena[y][x]===0) continue outer;
		const row = arena.splice(y,1)[0].fill(0);
		arena.unshift(row);
		y++;
		rowCount++;
	}
	if(rowCount>0){
		player.lines += rowCount;
		player.score += (rowCount * 100) * player.level;
		if(player.lines >= player.level * 10){player.level++; dropInterval*=0.85}
		updateUI();
		playSound('clear');
	}
}

function updateUI(){
	scoreEl.textContent = player.score;
	linesEl.textContent = player.lines;
	levelEl.textContent = player.level;
}

function drawMatrix(matrix,offset,context,blockSize=BLOCK){
	matrix.forEach((row,y)=>{
		row.forEach((val,x)=>{
			if(val!==0){
				context.fillStyle = colors[val];
				context.shadowColor = colors[val];
				context.shadowBlur = 12;
				roundRect(context,(x+offset.x)*blockSize,(y+offset.y)*blockSize,blockSize-1,blockSize-1,4);
				context.fill();
				context.shadowBlur = 0;
			}
		});
	});
}

function roundRect(ctx,x,y,w,h,r){
	ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}

function draw(){
	// background
	ctx.clearRect(0,0,canvas.width,canvas.height);
	// subtle scanline
	ctx.fillStyle = 'rgba(0,0,0,0.15)';
	ctx.fillRect(0,0,canvas.width,canvas.height);

	// draw arena
	drawMatrix(arena,{x:0,y:0},ctx);
	// draw player
	drawMatrix(player.matrix,player.pos,ctx);

	// draw grid lines
	ctx.strokeStyle = 'rgba(0,240,255,0.04)'; ctx.lineWidth = 1;
	for(let x=1;x<COLS;x++){ ctx.beginPath(); ctx.moveTo(x*BLOCK,0); ctx.lineTo(x*BLOCK,canvas.height); ctx.stroke(); }
	for(let y=1;y<ROWS;y++){ ctx.beginPath(); ctx.moveTo(0,y*BLOCK); ctx.lineTo(canvas.width,y*BLOCK); ctx.stroke(); }

	// next piece
	nctx.clearRect(0,0,nextCanvas.width,nextCanvas.height);
	const scale = 18; // small block size for preview
	const next = player.next;
	if(next){
		const ox = Math.floor((nextCanvas.width - next[0].length*scale) / 2 / scale);
		const oy = Math.floor((nextCanvas.height - next.length*scale) / 2 / scale);
		drawMatrix(next,{x:ox,y:oy},nctx,scale);
	}
}

function update(time=0){
	if(paused) { lastTime = time; requestAnimationFrame(update); return; }
	const delta = time - lastTime; lastTime = time;
	dropCounter += delta;
	if(dropCounter > dropInterval){ playerDrop(); }
	draw();
	requestAnimationFrame(update);
}

document.addEventListener('keydown',e=>{
	if(gameOver) return;
	if(e.key==='ArrowLeft'){ player.pos.x--; if(collide(arena,player)) player.pos.x++; }
	else if(e.key==='ArrowRight'){ player.pos.x++; if(collide(arena,player)) player.pos.x--; }
	else if(e.key==='ArrowDown'){ playerDrop(); }
	else if(e.key==='ArrowUp'){ rotate(player.matrix,1); if(collide(arena,player)){ rotate(player.matrix,-1); } }
	else if(e.code==='Space'){
		while(!collide(arena,player)) player.pos.y++; player.pos.y--; merge(arena,player); sweep(); reset(); dropCounter=0; playSound('drop');
	}
});

startBtn.addEventListener('click',()=>{ gameOver=false; arena=createMatrix(COLS,ROWS); player.score=0; player.lines=0; player.level=1; dropInterval=1000; reset(); updateUI(); requestAnimationFrame(update); });
pauseBtn.addEventListener('click',()=>{ paused = !paused; pauseBtn.textContent = paused? 'Resume' : 'Pause'; });
soundBtn.addEventListener('click',()=>{ soundOn = !soundOn; soundBtn.textContent = 'Sound: ' + (soundOn? 'On':'Off'); });

// sound using simple oscillator
const audioCtx = new (window.AudioContext||window.webkitAudioContext)();
function playSound(type){ if(!soundOn) return; try{ const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.connect(g); g.connect(audioCtx.destination);
	if(type==='clear'){ o.frequency.value=800; g.gain.setValueAtTime(0.04,audioCtx.currentTime); o.start(); o.stop(audioCtx.currentTime+0.08); }
	else if(type==='drop'){ o.frequency.value=120; g.gain.setValueAtTime(0.06,audioCtx.currentTime); o.start(); o.stop(audioCtx.currentTime+0.05); }
	else{ o.frequency.value=440; g.gain.setValueAtTime(0.03,audioCtx.currentTime); o.start(); o.stop(audioCtx.currentTime+0.05); }
}catch(e){}
}

// initialize preview canvas styles
nctx.imageSmoothingEnabled = false;
nctx.save(); nctx.translate(0.5,0.5);

// initialize
player.next = createPiece(pieces[pieces.length*Math.random()|0]);
reset(); updateUI(); requestAnimationFrame(update);


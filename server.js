
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const players = {};

const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>INGUSH WORLD</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#17251e;color:white;font-family:Arial}
header{background:#101b16;padding:14px;text-align:center}
h1{margin:0;color:#55e69a;font-size:25px}
#info{padding:10px;text-align:center}
canvas{display:block;width:100%;height:55vh;background:#597b55;touch-action:none}
#chat{padding:10px}
#messages{height:90px;overflow:auto;background:#101b16;padding:8px;margin-bottom:8px}
input{padding:12px;border:0;border-radius:8px;width:72%}
button{padding:12px;border:0;border-radius:8px;background:#39c77b;color:#082416;font-weight:bold}
.controls{display:flex;justify-content:center;gap:12px;padding:10px}
.controls button{width:65px;height:55px;font-size:22px}
</style>
</head>
<body>
<header><h1>INGUSH WORLD</h1><div>Твой город. Твоя история.</div></header>
<div id="info">Подключение...</div>
<canvas id="game"></canvas>
<div class="controls">
<button id="left">←</button>
<button id="up">↑</button>
<button id="down">↓</button>
<button id="right">→</button>
</div>
<div id="chat">
<b>Общий чат</b>
<div id="messages"></div>
<input id="message" placeholder="Напиши сообщение">
<button id="send">Отправить</button>
</div>
<script src="/socket.io/socket.io.js"></script>
<script>
const socket=io();
const canvas=document.getElementById("game");
const ctx=canvas.getContext("2d");
const info=document.getElementById("info");
const messages=document.getElementById("messages");
let players={};
let keys={};
let me=null;

function resize(){
 canvas.width=canvas.clientWidth;
 canvas.height=canvas.clientHeight;
}
window.addEventListener("resize",resize);
resize();

socket.on("connect",()=>{
 me=socket.id;
 info.textContent="Ты в игре! Твой ID: "+me.slice(0,5);
});
socket.on("players",p=>{players=p;draw()});
socket.on("chat",m=>{
 const line=document.createElement("div");
 line.textContent=m;
 messages.appendChild(line);
 messages.scrollTop=messages.scrollHeight;
});
function draw(){
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle="#597b55";
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle="#444b49";
 ctx.fillRect(0,canvas.height*.43,canvas.width,75);
 ctx.fillRect(canvas.width*.43,0,75,canvas.height);
 ctx.strokeStyle="#f5dc72";
 ctx.setLineDash([18,15]);
 ctx.beginPath();
 ctx.moveTo(0,canvas.height*.43+37);
 ctx.lineTo(canvas.width,canvas.height*.43+37);
 ctx.moveTo(canvas.width*.43+37,0);
 ctx.lineTo(canvas.width*.43+37,canvas.height);
 ctx.stroke();
 ctx.setLineDash([]);
 for(const id in players){
  const p=players[id];
  const x=p.x/1000*canvas.width;
  const y=p.y/700*canvas.height;
  ctx.fillStyle=id===me?"#ffdb54":"#55dfff";
  ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="white";ctx.font="12px Arial";
  ctx.textAlign="center";
  ctx.fillText(id===me?"Ты":p.name,x,y-19);
 }
}
function move(){
 let dx=0,dy=0;
 if(keys.ArrowLeft||keys.a)dx--;
 if(keys.ArrowRight||keys.d)dx++;
 if(keys.ArrowUp||keys.w)dy--;
 if(keys.ArrowDown||keys.s)dy++;
 if(dx||dy)socket.emit("move",{dx,dy});
}
setInterval(move,80);
document.addEventListener("keydown",e=>{keys[e.key]=true});
document.addEventListener("keyup",e=>{keys[e.key]=false});
function hold(id,key){
 const b=document.getElementById(id);
 b.addEventListener("pointerdown",e=>{e.preventDefault();keys[key]=true});
 b.addEventListener("pointerup",()=>keys[key]=false);
 b.addEventListener("pointerleave",()=>keys[key]=false);
}
hold("left","ArrowLeft");hold("right","ArrowRight");
hold("up","ArrowUp");hold("down","ArrowDown");
function send(){
 const input=document.getElementById("message");
 if(input.value.trim())socket.emit("chat",input.value.trim());
 input.value="";
}
document.getElementById("send").onclick=send;
document.getElementById("message").addEventListener("keydown",e=>{
 if(e.key==="Enter")send();
});
</script>
</body>
</html>`;

app.get("/",(req,res)=>res.send(html));

io.on("connection",socket=>{
 players[socket.id]={
  x:500+Math.random()*100,
  y:300+Math.random()*100,
  name:"Игрок"
 };
 io.emit("players",players);

 socket.on("move",data=>{
  const p=players[socket.id];
  if(!p)return;
  p.x=Math.max(15,Math.min(985,p.x+data.dx*12));
  p.y=Math.max(15,Math.min(685,p.y+data.dy*12));
  io.emit("players",players);
 });

 socket.on("chat",message=>{
  if(typeof message!=="string")return;
  const clean=message.trim().slice(0,200);
  if(clean)io.emit("chat","Игрок: "+clean);
 });

 socket.on("disconnect",()=>{
  delete players[socket.id];
  io.emit("players",players);
 });
});

const PORT=process.env.PORT||3000;
server.listen(PORT,"0.0.0.0",()=>{
 console.log("INGUSH WORLD запущен на порту "+PORT);
});

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ ok: true, app: "AB Sim" }));

const rooms = new Map();
const users = new Map();
const makeCode = () => String(1000 + crypto.randomInt(9000));
function safeUser(s) { return users.get(s.id) || { id:s.id, name:"کاربر", photo:"", friends:[] }; }
function roomUsers(code) {
  const r=rooms.get(code); if(!r) return [];
  return [...r.members].map(id=>safeUser(io.sockets.sockets.get(id)||{id}));
}
function broadcastRoom(code) {
  const r=rooms.get(code); if(!r) return;
  io.to(code).emit("room:members", { members: roomUsers(code), admin:r.admin, locked:r.locked });
}
io.on("connection", socket => {
  socket.on("profile:update", data => {
    const old=users.get(socket.id)||{};
    users.set(socket.id,{...old,id:socket.id,name:String(data?.name||"کاربر").slice(0,24),photo:String(data?.photo||"").slice(0,300000)});
    const code=socket.data.room; if(code) broadcastRoom(code);
  });
  socket.on("room:create", (profile, cb) => {
    let code; do { code=makeCode(); } while(rooms.has(code));
    users.set(socket.id,{id:socket.id,name:String(profile?.name||"کاربر").slice(0,24),photo:String(profile?.photo||"").slice(0,300000)});
    rooms.set(code,{members:new Set([socket.id]),admin:socket.id,locked:false});
    socket.join(code); socket.data.room=code;
    cb?.({ok:true,code}); broadcastRoom(code);
  });
  socket.on("room:join", ({code,profile}, cb) => {
    code=String(code||"");
    const r=rooms.get(code);
    if(!/^\d{4}$/.test(code)||!r) return cb?.({ok:false,error:"اتاق پیدا نشد"});
    if(r.locked && !r.members.has(socket.id)) return cb?.({ok:false,error:"اتاق قفل است"});
    users.set(socket.id,{id:socket.id,name:String(profile?.name||"کاربر").slice(0,24),photo:String(profile?.photo||"").slice(0,300000)});
    const peers=[...r.members].map(id=>({id,user:users.get(id)||{name:"کاربر"}}));
    r.members.add(socket.id); socket.join(code); socket.data.room=code;
    cb?.({ok:true,code,peers,admin:r.admin});
    socket.to(code).emit("peer:joined",{id:socket.id,user:users.get(socket.id)});
    broadcastRoom(code);
  });
  socket.on("room:leave",()=>leave(socket));
  socket.on("chat:send", text => {
    const code=socket.data.room; if(!code||!rooms.has(code)) return;
    io.to(code).emit("chat:message",{id:socket.id,name:safeUser(socket).name,text:String(text||"").slice(0,500),at:Date.now()});
  });
  socket.on("room:lock", value => {
    const code=socket.data.room,r=rooms.get(code); if(!r||r.admin!==socket.id)return;
    r.locked=!!value; broadcastRoom(code);
  });
  socket.on("room:kick", id => {
    const code=socket.data.room,r=rooms.get(code); if(!r||r.admin!==socket.id||!r.members.has(id)||id===r.admin)return;
    const target=io.sockets.sockets.get(id); if(target){target.emit("room:kicked");leave(target);}
  });
  socket.on("room:sos", () => {
    const code=socket.data.room; if(code&&rooms.has(code)) socket.to(code).emit("room:sos",{name:safeUser(socket).name,at:Date.now()});
  });
  socket.on("webrtc:offer",({to,offer})=>io.to(to).emit("webrtc:offer",{from:socket.id,offer}));
  socket.on("webrtc:answer",({to,answer})=>io.to(to).emit("webrtc:answer",{from:socket.id,answer}));
  socket.on("webrtc:ice",({to,candidate})=>io.to(to).emit("webrtc:ice",{from:socket.id,candidate}));
  socket.on("disconnect",()=>leave(socket));
});
function leave(socket){
  const code=socket.data.room; if(!code)return;
  const r=rooms.get(code); if(!r)return;
  r.members.delete(socket.id); socket.leave(code); socket.data.room=null;
  socket.to(code).emit("peer:left",{id:socket.id});
  if(!r.members.size) rooms.delete(code);
  else { if(r.admin===socket.id) r.admin=[...r.members][0]; broadcastRoom(code); }
}
const port=process.env.PORT||3000;
server.listen(port,()=>console.log("AB Sim listening on "+port));

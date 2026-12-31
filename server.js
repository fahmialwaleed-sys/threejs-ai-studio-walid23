
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const app = express();
app.use(express.json());

const server = new McpServer({
  name: "threejs-ai-studio",
  version: "1.0.0"
});

server.tool(
  "create_3d_scene",
  "Create a semi-realistic Three.js 3D animation scene.",
  {
    scene: z.enum(["city", "forest", "room"]).default("city"),
    mood: z.string().default("cinematic sunset")
  },
  async ({ scene, mood }) => {
    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Three.js AI Studio</title>
<style>
body { margin:0; overflow:hidden; background:#222; }
#info {
position:fixed;top:12px;left:12px;
color:white;background:#0009;
padding:12px;border-radius:8px;
font-family:Arial;
}
</style>
<script type="importmap">
{
 "imports":{
 "three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
 }
}
</script>
</head>
<body>

<div id="info">THREE.JS AI STUDIO<br>${scene} - ${mood}</div>

<script type="module">
import * as THREE from "three";

const world = new THREE.Scene();
world.background = new THREE.Color(0x899db5);
world.fog = new THREE.Fog(0x899db5,30,100);

const camera = new THREE.PerspectiveCamera(
55,innerWidth/innerHeight,0.1,200
);
camera.position.set(18,14,22);

const renderer = new THREE.WebGLRenderer({
antialias:true
});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

world.add(new THREE.HemisphereLight(0xddeeff,0x444444,2));

const sun = new THREE.DirectionalLight(0xffd5a0,3);
sun.position.set(-20,30,15);
sun.castShadow = true;
world.add(sun);

const floor = new THREE.Mesh(
new THREE.PlaneGeometry(150,150),
new THREE.MeshStandardMaterial({color:0x52634f})
);
floor.rotation.x = -Math.PI/2;
floor.receiveShadow = true;
world.add(floor);

const cars = [];

if ("${scene}" === "city") {

const road = new THREE.Mesh(
new THREE.BoxGeometry(12,.15,100),
new THREE.MeshStandardMaterial({color:0x252a30})
);
road.position.y=.05;
world.add(road);

for(let z=-45;z<=45;z+=12) {
for(let x of [-12,12]) {

const h=10+Math.random()*16;

const building=new THREE.Mesh(
new THREE.BoxGeometry(7,h,9),
new THREE.MeshStandardMaterial({
color:0x687b8b,
roughness:.8
})
);

building.position.set(x,h/2,z);
building.castShadow=true;
world.add(building);

for(let y=2;y<h-1;y+=2.5) {
const win=new THREE.Mesh(
new THREE.BoxGeometry(.08,.7,.7),
new THREE.MeshStandardMaterial({
color:0xa8c8dc,
emissive:0x24445c,
emissiveIntensity:.5
})
);
win.position.set(x+(x<0?3.55:-3.55),y,z);
world.add(win);
}
}
}

for(let i=0;i<4;i++) {
const car=new THREE.Mesh(
new THREE.BoxGeometry(1.8,.8,3.5),
new THREE.MeshStandardMaterial({
color:[0xc53b32,0xffffff,0x244a83,0xe0a52b][i],
metalness:.3,
roughness:.4
})
);
car.position.set(i%2===0?-2.5:2.5,.55,-30+i*20);
world.add(car);
cars.push(car);
}

} else {

for(let i=0;i<25;i++) {
const object=new THREE.Mesh(
new THREE.SphereGeometry(1.5,16,12),
new THREE.MeshStandardMaterial({
color:0x43845a
})
);
object.position.set(
(Math.random()-.5)*30,
1.5,
(Math.random()-.5)*40
);
world.add(object);
}
}

const clock=new THREE.Clock();

function animate() {
requestAnimationFrame(animate);

const t=clock.getElapsedTime();

cars.forEach((car,i)=>{
car.position.z += .1;
if(car.position.z>50) car.position.z=-50;
});

camera.position.x=18+Math.sin(t*.12)*2;
camera.lookAt(0,5,0);

renderer.render(world,camera);
}

animate();

window.addEventListener("resize",()=>{
camera.aspect=innerWidth/innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(innerWidth,innerHeight);
});
</script>
</body>
</html>`;

    return {
      content: [{
        type: "text",
        text: html
      }]
    };
  }
);

app.get("/", (req,res)=>{
res.send("Three.js AI Studio MCP is running!");
});

app.all("/mcp", async (req,res)=>{
const transport = new StreamableHTTPServerTransport({
sessionIdGenerator: undefined
});

res.on("close",()=>transport.close());

try {
await server.connect(transport);
await transport.handleRequest(req,res,req.body);
} catch(error) {
console.error(error);
if(!res.headersSent) {
res.status(500).send("MCP server error");
}
}
});

const PORT=process.env.PORT || 3000;

app.listen(PORT,"0.0.0.0",()=>{
console.log("Three.js AI Studio running on port "+PORT);
});

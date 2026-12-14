// Optional live data server (no dependencies). Runs the factory simulation on the
// server and pushes a snapshot every 1.5 s with Server-Sent Events, so every
// browser sees the same factory.
//
//   node server/stream-server.mjs            → http://localhost:8787/stream
//   open dashboard.html?stream=http://localhost:8787/stream
//
// For real equipment, replace Sim.step() with readings from an MQTT broker or an
// OPC UA client (for example the "mqtt" or "node-opcua" packages) and keep the
// same snapshot shape.
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DEMO_COMPANY } = require('../js/core/company.js');
const { Sim } = require('../js/core/sim.js');

const PORT = Number(process.env.PORT || 8787);
const TICK_MS = Number(process.env.TICK_MS || 1500);
Sim.init(DEMO_COMPANY);

const clients = new Set();
setInterval(() => {
  Sim.step();
  const data = `data: ${JSON.stringify(Sim.snapshot())}\n\n`;
  for (const res of clients) res.write(data);
}, TICK_MS);

http.createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*' };
  if (req.url === '/stream') {
    res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`data: ${JSON.stringify(Sim.snapshot())}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
  } else if (req.url === '/health') {
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, minute: Sim.minute, clients: clients.size, machines: DEMO_COMPANY.machines.length }));
  } else {
    res.writeHead(404, cors); res.end();
  }
}).listen(PORT, () => console.log(`Pulso live data on http://localhost:${PORT}/stream`));

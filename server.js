const express = require('express'); 
const redis = require('redis'); 
const app = express(); 

app.use(express.static('Picture')); 
const client = redis.createClient({ url: 'redis://redis-db:6379' }); 
client.on('error', (err) => console.log('Redis Client Error', err)); 

async function startServer() { 
    await client.connect(); 
    if (!(await client.exists('visits'))) await client.set('visits', 0); 

    app.get('/', async (req, res) => { 
        const visits = await client.incr('visits'); 
        let rStatus = 'connected';
        try { if (await client.ping() !== 'PONG') rStatus = 'disconnected'; } catch(e) { rStatus = 'unhealthy'; }

        res.send(` 
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Workspace Dashboard</title>
                <style>
                    body { font-family: sans-serif; background-color: #f8fafc; margin: 0; padding: 30px; color: #1e293b; }
                    .dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 30px; width: 100%; box-sizing: border-box; }
                    @media (max-width: 900px) { .dashboard-grid { grid-template-columns: 1fr; } }
                    .card { background: white; border: 1px solid #cbd5e1; border-radius: 12px; padding: 25px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); height: fit-content; }
                    h1 { margin-top: 0; font-size: 2.2rem; color: #0f172a; }
                    .img-row { display: flex; gap: 15px; width: 100%; margin-top: 20px; }
                    .img-row img { flex: 1; min-width: 0; height: auto; border-radius: 8px; object-fit: cover; max-height: 250px; }
                    .game-container { border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; background: white; display: flex; flex-direction: column; }
                    .btn { flex: 1; color: white; border: none; padding: 14px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 15px; }
                </style>
            </head>
            <body>

                <!-- Dashboard Outer Layout Grid Structure -->
                <div class="dashboard-grid">
                    
                    <!-- COLUMN 1: System Monitoring & Media Stream -->
                    <div>
                        <div class="card">
                            <h1>Welcome to the App!</h1> 
                            <p style="font-size: 1.1rem; font-weight: 500;">Total visits count: <span style="color:#2563eb; font-weight:bold; font-size:1.3rem;">${visits}</span></p> 

                            <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:20px; border-radius:8px; font-family:monospace; margin-top:15px;">
                                <p style="margin:0 0 8px 0; color:#166534; font-weight:bold; font-size:15px;">System Health Status:</p>
                                <ul style="margin:0; padding-left:20px; color:#14532d; line-height:1.6; font-size:14px;">
                                    <li><strong>Status:</strong> healthy</li>
                                    <li><strong>Redis:</strong> ${rStatus}</li>
                                    <li><strong>Timestamp:</strong> ${new Date().toLocaleString("en-SG", { timeZone: "Asia/Singapore" })}</li>
                                </ul>
                            </div>

                            <div class="img-row"> 
                                <img src="/kirby.gif" alt="Kirby Walk"/> 
                                <img src="/kirby-suck.gif" alt="Kirby Eat"/> 
                            </div>
                        </div>
                    </div>

                    <!-- COLUMN 2: Full-Width Interactive Game Core Container -->
                    <div>
                        <div class="game-container" style="box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                            <div style="background:#0f172a; color:white; padding:20px; font-weight:bold; display:flex; justify-content:space-between; font-size:17px; align-items:center;">
                                <span>🐾 Neko Quest: Cat RPG</span>
                                <span id="sc" style="display:none; background:#334155; padding:4px 12px; border-radius:6px; font-family:monospace;">Fish: 0</span>
                            </div>
                            <div style="padding:25px;">
                                <div id="sel" style="display:flex; gap:20px; justify-content:space-around;">
                                    <div onclick="selCat('Mochi','🐱')" style="border:2px solid #e2e8f0; padding:25px 15px; border-radius:8px; cursor:pointer; background:white; width:30%; text-align:center; font-size:18px;">Silks<br><span style="font-size:35px;">🐱</span><br><b>Mochi</b></div>
                                    <div onclick="selCat('Katsu','🐈')" style="border:2px solid #e2e8f0; padding:25px 15px; border-radius:8px; cursor:pointer; background:white; width:30%; text-align:center; font-size:18px;">Tabby<br><span style="font-size:35px;">🐈</span><br><b>Katsu</b></div>
                                    <div onclick="selCat('Luna','🐈‍⬛')" style="border:2px solid #e2e8f0; padding:25px 15px; border-radius:8px; cursor:pointer; background:white; width:30%; text-align:center; font-size:18px;">Void<br><span style="font-size:35px;">🐈‍⬛</span><br><b>Luna</b></div>
                                </div>
                                <div id="play" style="display:none;">
                                    <h3 id="name" style="margin:0 0 15px 0; color:#1e293b; font-size:20px;"></h3>
                                    <div id="log" style="height:160px; background:#0f172a; color:#38bdf8; font-family:monospace; padding:15px; border-radius:8px; overflow-y:auto; font-size:14px; margin-bottom:20px; line-height:1.5;"></div>
                                    <div style="display:flex; gap:12px;">
                                        <button class="btn" onclick="act('explore')" style="background:#3b82f6;">🧭 Explore</button>
                                        <button class="btn" onclick="act('fish')" style="background:#06b6d4;">🎣 Fish</button>
                                        <button class="btn" onclick="act('rest')" style="background:#10b981;">💤 Rest</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>

                <script>
                    let cat = '', fish = 0;
                    function selCat(n, a) {
                        cat = n;
                        document.getElementById('name').innerText = a + " " + n + " is ready for the journey!";
                        document.getElementById('sel').style.display = 'none';
                        document.getElementById('play').style.display = 'block';
                        document.getElementById('sc').style.display = 'inline';
                        log("Game started! Use the dashboard tools to interact.");
                    }
                    function act(a) {
                        if(!cat) return;
                        if(a === 'explore') {
                            const ev = [cat+" wandered into an empty cardboard box! 📦", cat+" chased a laser light trail!", cat+" stood their ground against a dog! 🐕", cat+" raided the kitchen treat cabinet! 🍗"];
                            log(ev[Math.floor(Math.random()*ev.length)]);
                        } else if(a === 'fish') {
                            if(Math.random() > 0.4) { fish++; document.getElementById('sc').innerText = "Fish: " + fish; log("🎣 Boom! Hooked a delicious salmon!"); }
                            else { log("💨 Quick splash! The fish swam away..."); }
                        } else { log("💤 Loaf mode activated. Snoozing safely..."); }
                    }
                    function log(t) {
                        const l = document.getElementById('log');
                        l.innerHTML += "<br>> " + t;
                        l.scrollTop = l.scrollHeight;
                    }
                </script>
            </body>
            </html>
        `); 
    }); 

    app.listen(8080, () => console.log('Web server is running on port 8080')); 
} 
startServer();

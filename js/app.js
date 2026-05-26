// app.js — Pega la UI con el flasher. Pensado para uso simple (Jko).
import { WebSerialTransport } from "./webserial.js";
import { flashAttiny85 } from "./flasher.js";

const $ = (id) => document.getElementById(id);
const logBox = $("log");
const bar = $("bar");
const btn = $("flashBtn");

function log(msg, cls = "") {
  const line = document.createElement("div");
  if (cls) line.className = cls;
  line.textContent = msg;
  logBox.appendChild(line);
  logBox.scrollTop = logBox.scrollHeight;
}

function setProgress(done, total) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  bar.style.width = pct + "%";
  bar.textContent = pct + "%";
}

function setBusy(busy) {
  btn.disabled = busy;
  btn.textContent = busy ? "Grabando…" : "🔌 Conectar y grabar";
}

async function loadFirmware() {
  const file = document.querySelector('input[name="fw"]:checked').value;
  const res = await fetch("firmware/" + file, { cache: "no-store" });
  if (!res.ok) throw new Error("No pude cargar el firmware " + file);
  return res.text();
}

async function run() {
  if (!("serial" in navigator)) {
    log("Tu navegador no soporta Web Serial. Usa Chrome o Edge de escritorio.", "err");
    return;
  }

  logBox.innerHTML = "";
  setProgress(0, 1);
  setBusy(true);

  let transport;
  try {
    const hexText = await loadFirmware();

    log("Selecciona el puerto del programador (Arduino Nano) en el diálogo…");
    const port = await navigator.serial.requestPort();
    transport = new WebSerialTransport(port);
    await transport.open(19200);
    // dar un instante a ArduinoISP por si el puerto reseteó el Nano
    await new Promise((r) => setTimeout(r, 200));

    const t0 = Date.now();
    await flashAttiny85(transport, hexText, {
      log: (m) => log(m),
      onProgress: setProgress,
    });
    log(`Tiempo: ${((Date.now() - t0) / 1000).toFixed(1)} s`, "ok");
    log("Ya puedes desconectar y usar tu chip. 🎉", "ok");
  } catch (e) {
    log("❌ " + e.message, "err");
    log("Sugerencias: revisa que el ATtiny85 esté bien colocado, el Nano conectado, " +
        "y que no haya otro programa usando el puerto.", "");
  } finally {
    if (transport) await transport.close();
    setBusy(false);
  }
}

btn.addEventListener("click", run);

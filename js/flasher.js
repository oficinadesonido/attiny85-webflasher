// flasher.js — Orquesta la grabación completa de un ATtiny85 vía ArduinoISP.
// Reutilizado por la página WebSerial y por el test de Node (mismo código).

import { STK500 } from "./stk500.js";
import { parseIntelHex } from "./intelhex.js";

export const ATTINY85_SIGNATURE = [0x1e, 0x93, 0x0b];

const sigHex = (s) => s.map((b) => "0x" + b.toString(16).padStart(2, "0")).join(" ");

/**
 * Graba un firmware (.hex) en el ATtiny85.
 * @param {{write:Function,read:Function,drain?:Function}} transport
 * @param {string} hexText  contenido del .hex
 * @param {object} opts  { log, onProgress, setFuses=true }
 */
export async function flashAttiny85(transport, hexText, opts = {}) {
  const log = opts.log || (() => {});
  const setFuses = opts.setFuses !== false;
  const { data } = parseIntelHex(hexText);

  const isp = new STK500(transport, { log, pageSize: 64 });

  log("Sincronizando con el programador (ArduinoISP)…");
  await isp.getSync();
  await isp.setDevice();

  log("Entrando en modo programación…");
  await isp.enterProgmode();

  try {
    const sig = await isp.readSignature();
    log("Firma del chip: " + sigHex(sig));
    const ok = sig[0] === ATTINY85_SIGNATURE[0] &&
               sig[1] === ATTINY85_SIGNATURE[1] &&
               sig[2] === ATTINY85_SIGNATURE[2];
    if (!ok) {
      throw new Error(
        "Firma inesperada (" + sigHex(sig) + "). ¿Hay un ATtiny85 bien colocado en el zócalo?"
      );
    }

    log("Borrando chip…");
    await isp.chipErase();

    if (setFuses) {
      log("Configurando fuses (8 MHz interno)…");
      await isp.writeFuses();
    }

    log(`Programando flash (${data.length} bytes)…`);
    await isp.programFlash(data, opts.onProgress);
  } finally {
    await isp.leaveProgmode().catch(() => {});
  }

  log("✅ Firmware grabado correctamente.");
}

# attiny85-webflasher

Graba un **ATtiny85** desde el navegador, con un clic, sin instalar nada.
Usa la placa programadora (Arduino Nano con **ArduinoISP**) y la **Web Serial API**.

👉 **Página:** https://oficinadesonido.github.io/attiny85-webflasher/

## Cómo se usa

1. Abre la página en **Chrome** o **Edge** de escritorio (Web Serial no existe en móvil ni en Firefox/Safari).
2. Conecta la placa programadora por USB y coloca un ATtiny85 en el zócalo.
3. Elige el firmware (**Blink** de prueba o **Sampler**) y pulsa **Conectar y grabar**.
4. Selecciona el puerto del Arduino en el diálogo. El log mostrará el progreso.

## Cómo funciona

El Arduino Nano corre el sketch **ArduinoISP**, que habla el protocolo **STK500v1**
por serie a 19200 baud. Esta página implementa ese protocolo en JavaScript puro
sobre Web Serial y graba el chip destino por SPI (ISP). No hay backend ni build:
es una web estática.

```
js/intelhex.js   Parser de Intel HEX -> imagen de flash
js/stk500.js     Protocolo STK500v1 (sync, fuses, borrado, escritura por páginas)
js/flasher.js    Orquestación (firma, borrado, fuses 8 MHz, programación)
js/webserial.js  Transporte Web Serial (navegador)
js/app.js        Interfaz de usuario
firmware/*.hex   Firmwares precompilados para ATtiny85
test/            Validación del MISMO protocolo en Node (node-serialport)
```

El ATtiny85 se graba a **8 MHz interno** (fuses `lfuse=0xE2 hfuse=0xDF efuse=0xFF`).

## Regenerar los firmwares (.hex)

Con [`arduino-cli`](https://arduino.github.io/arduino-cli/) y el core `ATTinyCore:avr`:

```bash
FQBN="ATTinyCore:avr:attinyx5:chip=85,clock=8internal,bod=disable"
arduino-cli compile -b "$FQBN" --output-dir out ruta/al/sketch
cp out/*.hex firmware/nombre.hex
```

## Validar el protocolo en hardware (Node)

```bash
npm install
node test/node-flash.mjs /dev/ttyUSB0 firmware/blink.hex
```

## Créditos

- Sketch [ArduinoISP](https://github.com/arduino/arduino-examples) (Randall Bohn / Arduino).
- Hardware basado en este [proyecto de Instructables](https://www.instructables.com/Programming-the-ATTiny85-ATTiny84-and-ATMega328P-A/).

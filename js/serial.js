/**
 * StrawberryGuard Web Serial Integration for Arduino Nano + DHT22
 * Default protocol: T=23.4,H=61.2
 * Supports intermittent USB connection, manual fallback, and clearly labeled simulation mode.
 */

export function isWebSerialSupported() {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

export function parseSerialLine(line, customRegex = null) {
  const clean = (line || "").trim();
  if (!clean) return { type: "empty", raw: clean };
  if (clean.startsWith("ERR=")) return { type: "error", code: clean.slice(4), raw: clean };
  if (clean.startsWith("STATUS=")) return { type: "status", message: clean, raw: clean };

  let t = null;
  let h = null;
  if (customRegex) {
    try {
      const m = new RegExp(customRegex).exec(clean);
      if (m && m.length >= 3) {
        t = parseFloat(m[1]);
        h = parseFloat(m[2]);
      }
    } catch {
      return { type: "invalid", raw: clean, reason: "Invalid custom regex" };
    }
  } else {
    const m = /T\s*=\s*(-?\d+(?:\.\d+)?)\s*[,;\s]+H\s*=\s*(-?\d+(?:\.\d+)?)/i.exec(clean);
    if (m) {
      t = parseFloat(m[1]);
      h = parseFloat(m[2]);
    }
  }

  if (t === null || h === null || Number.isNaN(t) || Number.isNaN(h)) {
    return { type: "invalid", raw: clean, reason: "Unrecognized line format" };
  }
  if (t < -40 || t > 80 || h < 0 || h > 100) {
    return { type: "invalid", raw: clean, reason: "Outside DHT22 physical range (-40..80 C, 0..100%)" };
  }
  return {
    type: "reading",
    temperature_c: Number(t.toFixed(2)),
    humidity_pct: Number(h.toFixed(2)),
    recorded_at: new Date().toISOString(),
    raw_line: clean,
    is_manual: false,
  };
}

export class ArduinoSessionReader {
  constructor() {
    this.port = null;
    this.reader = null;
    this.connected = false;
    this.keepReading = false;
    this.simTimer = null;
  }

  async listAuthorizedPorts() {
    if (!isWebSerialSupported()) return [];
    return await navigator.serial.getPorts();
  }

  async connect({ baudRate = 9600, port = null, onReading, onStatus, onError, customRegex = null }) {
    if (!isWebSerialSupported()) {
      throw new Error("Web Serial API is not supported in this browser. Use Chrome or Edge, or use Manual Entry.");
    }
    this.port = port || (await navigator.serial.requestPort());
    await this.port.open({ baudRate: Number(baudRate) || 9600 });
    this.connected = true;
    this.keepReading = true;
    const info = this.port.getInfo ? this.port.getInfo() : {};
    onStatus?.("connected", `USB Serial (${baudRate} baud${info.usbVendorId ? `, VID:${info.usbVendorId}` : ""})`);

    const decoder = new TextDecoderStream();
    const inputDone = this.port.readable.pipeTo(decoder.writable);
    this.reader = decoder.readable.getReader();
    let buffer = "";

    (async () => {
      try {
        while (this.keepReading) {
          const { value, done } = await this.reader.read();
          if (done) break;
          if (value) {
            buffer += value;
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? "";
            for (const ln of lines) {
              const parsed = parseSerialLine(ln, customRegex);
              if (parsed.type === "reading") onReading?.(parsed);
              else if (parsed.type === "error") onError?.(`Arduino sensor error: ${parsed.code}`);
              else if (parsed.type === "invalid" && parsed.raw) onError?.(`Ignored line (${parsed.reason}): ${parsed.raw}`);
            }
          }
        }
      } catch (err) {
        if (this.keepReading) onError?.(`Serial disconnected: ${err.message}`);
      } finally {
        try { await inputDone; } catch {}
        this.connected = false;
        onStatus?.("disconnected", "Disconnected");
      }
    })();
  }

  startSimulation() {
    throw new Error("Simulation mode has been disabled. Connect Arduino Nano via USB or use Manual Entry.");
  }

  stopSimulation() {}

  async disconnect() {
    this.stopSimulation();
    this.keepReading = false;
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }
    } catch {}
    try {
      if (this.port) {
        await this.port.close();
        this.port = null;
      }
    } catch {}
    this.connected = false;
  }
}

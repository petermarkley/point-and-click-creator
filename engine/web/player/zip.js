// Reads the uncompressed zip files the editor writes (.game packages).
(function () {
  "use strict";
  const PNC = (globalThis.PNC = globalThis.PNC || {});
  PNC.openPackage = async function (blob) {
    const bad = () => new Error("This is not a complete game file.");
    const tailAt = Math.max(0, blob.size - 65557);
    const tail = new DataView(await blob.slice(tailAt).arrayBuffer());
    let e = tail.byteLength - 22;
    while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw bad();
    const count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), start = tail.getUint32(e + 16, true);
    const dir = new DataView(await blob.slice(start, start + size).arrayBuffer());
    const entries = new Map();
    for (let i = 0, p = 0; i < count; i++) {
      if (p + 46 > dir.byteLength || dir.getUint32(p, true) !== 0x02014b50 || dir.getUint16(p + 10, true) !== 0) throw bad();
      const nameLen = dir.getUint16(p + 28, true);
      const name = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nameLen));
      entries.set(name, { size: dir.getUint32(p + 24, true), at: dir.getUint32(p + 42, true) });
      p += 46 + nameLen + dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
    }
    return {
      async blob(name, type) {
        const it = entries.get(name);
        if (!it) throw bad();
        const head = new DataView(await blob.slice(it.at, it.at + 30).arrayBuffer());
        const at = it.at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
        return blob.slice(at, at + it.size, type);
      },
    };
  };
})();
